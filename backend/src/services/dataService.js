import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { localStore } from '../store/localStore.js';
import { MOODBOARD_GALLERY } from '../data/seedData.js';
import { makeId, normalizeBlend, roundMoney, slugify } from '../utils/helpers.js';
import {
  buildFeedbackAffinity,
  buildGradientFromBlend,
  buildSmartCart,
  computeVibeScore,
  getDominantPalette,
} from './recommendationService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

// ---------- Catalog loading ----------
export async function getCatalogBase() {
  if (!config.isSupabaseEnabled) {
    return {
      categories: localStore.categories,
      aesthetics: localStore.aesthetics,
      products: localStore.products,
      moodboardGallery: localStore.moodboardGallery,
    };
  }

  const [catRes, aesRes, prodRes, tagRes] = await Promise.all([
    supabaseAdmin.from('categories').select('*').order('sort_order', { ascending: true }),
    supabaseAdmin.from('aesthetic_tags').select('*').order('sort_order', { ascending: true }),
    supabaseAdmin.from('products').select('*').order('id', { ascending: true }),
    supabaseAdmin.from('product_aesthetic_tags').select('*'),
  ]);

  const queryError = catRes.error || aesRes.error || prodRes.error || tagRes.error;
  if (queryError) {
    throw Object.assign(new Error(`Supabase catalog query failed: ${queryError.message}`), {
      status: 500,
    });
  }

  const categories = catRes.data || [];
  const aesthetics = aesRes.data || [];
  const aesById = new Map(aesthetics.map((a) => [a.id, a.slug]));

  const tagsByProduct = new Map();
  for (const row of tagRes.data || []) {
    const slug = aesById.get(row.aesthetic_tag_id);
    if (!slug) continue;
    if (!tagsByProduct.has(row.product_id)) tagsByProduct.set(row.product_id, {});
    tagsByProduct.get(row.product_id)[slug] = Number(row.weight);
  }

  const products = (prodRes.data || []).map((p) => ({
    ...p,
    price: Number(p.price),
    rating: Number(p.rating),
    tags: tagsByProduct.get(p.id) || {},
  }));

  return {
    categories,
    aesthetics,
    products,
    moodboardGallery: MOODBOARD_GALLERY,
  };
}

function enrichProducts(products, categories, options = {}) {
  const {
    blend = [],
    palette = [],
    favoriteIds = new Set(),
    feedbackMap = new Map(),
    feedbackAffinity = {},
  } = options;

  const catById = new Map(categories.map((c) => [c.id, c]));

  return products.map((product) => {
    const category = catById.get(product.category_id) || null;
    const score = computeVibeScore(product, {
      blend,
      palette,
      feedbackAffinity,
      productFeedback: feedbackMap.get(product.id) || null,
    });
    return {
      ...product,
      category_name: category?.name || 'Accessories',
      category_slug: category?.slug || 'accessories',
      matchScore: score.matchScore,
      matchedTags: score.matchedTags,
      reasons: score.reasons,
      isFavorite: favoriteIds.has(product.id),
      feedback: feedbackMap.get(product.id) || null,
    };
  });
}

// ---------- User context helpers ----------
export async function getUserFavoritesIds(userId) {
  if (!userId) return new Set();
  if (!config.isSupabaseEnabled) {
    return new Set(
      localStore.state.favorites.filter((f) => f.user_id === userId).map((f) => f.product_id)
    );
  }
  const { data } = await supabaseAdmin
    .from('favorites')
    .select('product_id')
    .eq('user_id', userId);
  return new Set((data || []).map((r) => r.product_id));
}

export async function getUserFeedbackRows(userId) {
  if (!userId) return [];
  if (!config.isSupabaseEnabled) {
    return localStore.state.discovery_feedback.filter((f) => f.user_id === userId);
  }
  const { data } = await supabaseAdmin
    .from('discovery_feedback')
    .select('*')
    .eq('user_id', userId);
  return data || [];
}

// ---------- Profile ----------
export async function updateUserProfile(userId, updates) {
  const allowed = {};
  if (typeof updates.display_name === 'string') {
    allowed.display_name = updates.display_name.trim().slice(0, 80);
  }
  if (typeof updates.bio === 'string') {
    allowed.bio = updates.bio.trim().slice(0, 280);
  }
  if (typeof updates.avatar_url === 'string') {
    allowed.avatar_url = updates.avatar_url.trim().slice(0, 500);
  }
  if (updates.preferred_budget !== undefined) {
    const budget = Number(updates.preferred_budget);
    if (Number.isFinite(budget) && budget >= 500 && budget <= 500000) {
      allowed.preferred_budget = roundMoney(budget);
    }
  }
  if (Array.isArray(updates.preferred_categories)) {
    allowed.preferred_categories = updates.preferred_categories
      .filter((c) => typeof c === 'string')
      .slice(0, 10);
  }
  if (Array.isArray(updates.active_blend)) {
    allowed.active_blend = normalizeBlend(updates.active_blend);
  }

  if (!config.isSupabaseEnabled) {
    const user = localStore.state.users.find((u) => u.id === userId);
    if (!user) return null;
    Object.assign(user, allowed, { updated_at: new Date().toISOString() });
    localStore.save();
    return user;
  }

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update(allowed)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

// ---------- Products query ----------
export async function listProducts(query = {}, user = null) {
  const { categories, aesthetics, products } = await getCatalogBase();
  const userId = user?.id || null;

  const [favoriteIds, feedbackRows] = await Promise.all([
    getUserFavoritesIds(userId),
    getUserFeedbackRows(userId),
  ]);

  const productsById = new Map(products.map((p) => [p.id, p]));
  const feedbackMap = new Map(feedbackRows.map((r) => [r.product_id, r.action]));
  const feedbackAffinity = buildFeedbackAffinity(feedbackRows, productsById);

  let blend = [];
  if (query.blend) {
    blend = query.blend;
  } else if (query.aesthetic) {
    blend = [{ slug: String(query.aesthetic).toLowerCase(), percentage: 100 }];
  } else if (user?.active_blend?.length) {
    blend = user.active_blend;
  }

  const palette = Array.isArray(query.palette) ? query.palette : [];

  let enriched = enrichProducts(products, categories, {
    blend,
    palette,
    favoriteIds,
    feedbackMap,
    feedbackAffinity,
  });

  if (query.search) {
    const q = String(query.search).toLowerCase().trim();
    enriched = enriched.filter((p) => {
      const tagKeys = Object.keys(p.tags || {}).join(' ');
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q) ||
        tagKeys.includes(q)
      );
    });
  }

  if (query.category && query.category !== 'all') {
    const catSlug = String(query.category).toLowerCase();
    enriched = enriched.filter(
      (p) => p.category_slug === catSlug || p.category_id === query.category
    );
  }

  if (query.slot && query.slot !== 'all') {
    enriched = enriched.filter((p) => p.slot_type === query.slot);
  }

  if (query.aesthetic && query.aesthetic !== 'all') {
    const slug = String(query.aesthetic).toLowerCase();
    enriched = enriched.filter((p) => Number(p.tags?.[slug] || 0) >= 0.45);
  }

  if (query.featured === true || query.featured === 'true') {
    enriched = enriched.filter((p) => p.is_featured);
  }

  if (query.minPrice !== undefined && query.minPrice !== '') {
    const min = Number(query.minPrice);
    if (Number.isFinite(min)) enriched = enriched.filter((p) => p.price >= min);
  }

  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    const max = Number(query.maxPrice);
    if (Number.isFinite(max)) enriched = enriched.filter((p) => p.price <= max);
  }

  const sort = query.sort || (blend.length || palette.length ? 'match' : 'featured');
  switch (sort) {
    case 'price_asc':
      enriched.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      enriched.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      enriched.sort((a, b) => b.rating - a.rating || b.reviews_count - a.reviews_count);
      break;
    case 'match':
      enriched.sort((a, b) => b.matchScore - a.matchScore || b.rating - a.rating);
      break;
    default:
      enriched.sort(
        (a, b) =>
          Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)) ||
          b.matchScore - a.matchScore
      );
      break;
  }

  return {
    products: enriched,
    total: enriched.length,
    blendSummary: {
      blend: normalizeBlend(blend),
      gradient: buildGradientFromBlend(blend, aesthetics),
    },
  };
}

export async function getProductByIdOrSlug(idOrSlug, user = null) {
  const { categories, products } = await getCatalogBase();
  const userId = user?.id || null;
  const [favoriteIds, feedbackRows] = await Promise.all([
    getUserFavoritesIds(userId),
    getUserFeedbackRows(userId),
  ]);

  const productsById = new Map(products.map((p) => [p.id, p]));
  const feedbackMap = new Map(feedbackRows.map((r) => [r.product_id, r.action]));
  const feedbackAffinity = buildFeedbackAffinity(feedbackRows, productsById);

  const enriched = enrichProducts(products, categories, {
    blend: user?.active_blend || [],
    favoriteIds,
    feedbackMap,
    feedbackAffinity,
  });

  const target = enriched.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
  if (!target) return null;

  // Build top-3 aesthetic blend from the product's own tags to find harmonious peers
  const topTags = Object.entries(target.tags || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([slug, w]) => ({ slug, percentage: Math.round(w * 100) }));

  const related = enrichProducts(
    products.filter((p) => p.id !== target.id),
    categories,
    {
      blend: topTags,
      palette: target.palette,
      favoriteIds,
      feedbackMap,
      feedbackAffinity,
    }
  )
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 4);

  return { product: target, related };
}

// ---------- Favorites ----------
export async function listFavorites(userId) {
  const { categories, products } = await getCatalogBase();
  const favoriteIds = await getUserFavoritesIds(userId);
  const enriched = enrichProducts(
    products.filter((p) => favoriteIds.has(p.id)),
    categories,
    { favoriteIds }
  );
  return enriched;
}

export async function toggleFavorite(userId, productId) {
  if (!config.isSupabaseEnabled) {
    const idx = localStore.state.favorites.findIndex(
      (f) => f.user_id === userId && f.product_id === productId
    );
    if (idx >= 0) {
      localStore.state.favorites.splice(idx, 1);
      localStore.save();
      return { isFavorite: false, productId };
    }
    localStore.state.favorites.push({
      id: makeId('fav'),
      user_id: userId,
      product_id: productId,
      created_at: new Date().toISOString(),
    });
    localStore.save();
    return { isFavorite: true, productId };
  }

  const { data: existing } = await supabaseAdmin
    .from('favorites')
    .select('id')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .maybeSingle();

  if (existing) {
    await supabaseAdmin.from('favorites').delete().eq('id', existing.id);
    return { isFavorite: false, productId };
  }
  await supabaseAdmin.from('favorites').insert({ user_id: userId, product_id: productId });
  return { isFavorite: true, productId };
}

// ---------- Vibe Blends ----------
export async function listVibeBlends(userId) {
  if (!config.isSupabaseEnabled) {
    return localStore.state.vibe_blends
      .filter((v) => v.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  const { data } = await supabaseAdmin
    .from('vibe_blends')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return data || [];
}

export async function createVibeBlend(userId, { name, blend }) {
  const { aesthetics } = await getCatalogBase();
  const normalized = normalizeBlend(blend);
  if (!normalized.length) {
    const err = new Error('Please choose at least one aesthetic for your vibe blend.');
    err.status = 400;
    throw err;
  }
  const accentGradient = buildGradientFromBlend(normalized, aesthetics);
  const cleanName = String(name || 'Untitled Vibe').trim().slice(0, 64) || 'Untitled Vibe';

  if (!config.isSupabaseEnabled) {
    const record = {
      id: makeId('vb'),
      user_id: userId,
      name: cleanName,
      blend: normalized,
      accent_gradient: accentGradient,
      created_at: new Date().toISOString(),
    };
    localStore.state.vibe_blends.unshift(record);
    localStore.save();
    return record;
  }

  const { data, error } = await supabaseAdmin
    .from('vibe_blends')
    .insert({
      user_id: userId,
      name: cleanName,
      blend: normalized,
      accent_gradient: accentGradient,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteVibeBlend(userId, blendId) {
  if (!config.isSupabaseEnabled) {
    const before = localStore.state.vibe_blends.length;
    localStore.state.vibe_blends = localStore.state.vibe_blends.filter(
      (v) => !(v.id === blendId && v.user_id === userId)
    );
    localStore.save();
    return localStore.state.vibe_blends.length < before;
  }
  const { error } = await supabaseAdmin
    .from('vibe_blends')
    .delete()
    .eq('id', blendId)
    .eq('user_id', userId);
  if (error) throw error;
  return true;
}

// ---------- Moodboards ----------
export async function listMoodboards(userId) {
  if (!config.isSupabaseEnabled) {
    return localStore.state.moodboards
      .filter((m) => m.user_id === userId)
      .sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));
  }
  const { data } = await supabaseAdmin
    .from('moodboards')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  return data || [];
}

export async function createMoodboard(userId, payload) {
  const title = String(payload.title || 'Untitled Moodboard').trim().slice(0, 80) || 'Untitled Moodboard';
  const description = String(payload.description || '').trim().slice(0, 300);
  const cards = Array.isArray(payload.cards) ? payload.cards.slice(0, 24) : [];
  const palette = Array.isArray(payload.palette)
    ? payload.palette.filter((c) => typeof c === 'string').slice(0, 8)
    : [];
  const storagePaths = Array.isArray(payload.storage_paths) ? payload.storage_paths : [];

  if (!config.isSupabaseEnabled) {
    const now = new Date().toISOString();
    const record = {
      id: makeId('mb'),
      user_id: userId,
      title,
      description,
      cards,
      palette,
      storage_paths: storagePaths,
      created_at: now,
      updated_at: now,
    };
    localStore.state.moodboards.unshift(record);
    localStore.save();
    return record;
  }

  const { data, error } = await supabaseAdmin
    .from('moodboards')
    .insert({ user_id: userId, title, description, cards, palette, storage_paths: storagePaths })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateMoodboard(userId, moodboardId, payload) {
  const updates = {};
  if (typeof payload.title === 'string') updates.title = payload.title.trim().slice(0, 80);
  if (typeof payload.description === 'string') updates.description = payload.description.trim().slice(0, 300);
  if (Array.isArray(payload.cards)) updates.cards = payload.cards.slice(0, 24);
  if (Array.isArray(payload.palette)) {
    updates.palette = payload.palette.filter((c) => typeof c === 'string').slice(0, 8);
  }
  if (Array.isArray(payload.storage_paths)) updates.storage_paths = payload.storage_paths;

  if (!config.isSupabaseEnabled) {
    const board = localStore.state.moodboards.find(
      (m) => m.id === moodboardId && m.user_id === userId
    );
    if (!board) return null;
    Object.assign(board, updates, { updated_at: new Date().toISOString() });
    localStore.save();
    return board;
  }

  const { data, error } = await supabaseAdmin
    .from('moodboards')
    .update(updates)
    .eq('id', moodboardId)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function deleteMoodboard(userId, moodboardId) {
  if (!config.isSupabaseEnabled) {
    const before = localStore.state.moodboards.length;
    localStore.state.moodboards = localStore.state.moodboards.filter(
      (m) => !(m.id === moodboardId && m.user_id === userId)
    );
    localStore.save();
    return localStore.state.moodboards.length < before;
  }
  const { error } = await supabaseAdmin
    .from('moodboards')
    .delete()
    .eq('id', moodboardId)
    .eq('user_id', userId);
  if (error) throw error;
  return true;
}

export async function uploadMoodboardImage(userId, file) {
  const extMap = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
  };
  const ext = extMap[file.mimetype] || '.png';
  const fileName = `${Date.now()}-${makeId('img')}${ext}`;
  const storagePath = `${userId}/${fileName}`;

  if (config.isSupabaseEnabled) {
    const { error } = await supabaseAdmin.storage
      .from(config.storageBucket)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });
    if (error) throw error;
    const { data } = supabaseAdmin.storage.from(config.storageBucket).getPublicUrl(storagePath);
    return { image_url: data.publicUrl, storage_path: storagePath };
  }

  const userDir = path.join(UPLOADS_DIR, userId);
  fs.mkdirSync(userDir, { recursive: true });
  fs.writeFileSync(path.join(userDir, fileName), file.buffer);
  return { image_url: `/uploads/${storagePath}`, storage_path: storagePath };
}

// ---------- Collections ----------
export async function listCollections(user = null) {
  const { categories, products } = await getCatalogBase();
  const productsById = new Map(enrichProducts(products, categories).map((p) => [p.id, p]));
  const userId = user?.id || null;

  let savedIds = new Set();
  let allCols = [];

  if (!config.isSupabaseEnabled) {
    if (userId) {
      savedIds = new Set(
        localStore.state.saved_collections
          .filter((s) => s.user_id === userId)
          .map((s) => s.collection_id)
      );
    }
    const curated = localStore.curatedCollections.map((c) => ({
      ...c,
      product_ids: c.product_ids || [],
    }));
    const personal = userId
      ? localStore.state.collections
          .filter((c) => c.owner_id === userId)
          .map((c) => ({
            ...c,
            product_ids: localStore.state.collection_products
              .filter((cp) => cp.collection_id === c.id)
              .sort((a, b) => a.position - b.position)
              .map((cp) => cp.product_id),
          }))
      : [];
    allCols = [...curated, ...personal];
  } else {
    const query = supabaseAdmin.from('collections').select('*');
    const { data: cols } = userId
      ? await query.or(`is_curated.eq.true,owner_id.eq.${userId}`)
      : await query.eq('is_curated', true);

    const colIds = (cols || []).map((c) => c.id);
    const { data: links } = colIds.length
      ? await supabaseAdmin
          .from('collection_products')
          .select('*')
          .in('collection_id', colIds)
          .order('position', { ascending: true })
      : { data: [] };

    if (userId) {
      const { data: saved } = await supabaseAdmin
        .from('saved_collections')
        .select('collection_id')
        .eq('user_id', userId);
      savedIds = new Set((saved || []).map((s) => s.collection_id));
    }

    const byCol = new Map();
    for (const l of links || []) {
      if (!byCol.has(l.collection_id)) byCol.set(l.collection_id, []);
      byCol.get(l.collection_id).push(l.product_id);
    }
    allCols = (cols || []).map((c) => ({ ...c, product_ids: byCol.get(c.id) || [] }));
  }

  return allCols.map((col) => {
    const resolvedProducts = (col.product_ids || []).map((id) => productsById.get(id)).filter(Boolean);
    const totalPrice = roundMoney(resolvedProducts.reduce((sum, p) => sum + Number(p.price), 0));
    return {
      ...col,
      products: resolvedProducts,
      productCount: resolvedProducts.length,
      totalPrice,
      palette: getDominantPalette(resolvedProducts),
      isSaved: savedIds.has(col.id),
      isOwner: Boolean(userId && col.owner_id === userId),
    };
  });
}

export async function getCollectionByIdOrSlug(idOrSlug, user = null) {
  const all = await listCollections(user);
  return all.find((c) => c.id === idOrSlug || c.slug === idOrSlug) || null;
}

export async function createCollection(userId, payload) {
  const { aesthetics, products } = await getCatalogBase();
  const title = String(payload.title || 'My Collection').trim().slice(0, 80) || 'My Collection';
  const subtitle = String(payload.subtitle || 'Personal curation').trim().slice(0, 120);
  const description = String(payload.description || '').trim().slice(0, 400);
  const productIds = Array.isArray(payload.product_ids)
    ? [...new Set(payload.product_ids.filter((id) => typeof id === 'string'))].slice(0, 24)
    : [];
  const aestheticSlugs = Array.isArray(payload.aesthetic_slugs)
    ? payload.aesthetic_slugs.filter((s) => typeof s === 'string').slice(0, 3)
    : [];

  const firstProduct = products.find((p) => productIds.includes(p.id));
  const coverImage = payload.cover_image || firstProduct?.image_url || '/images/catalog/champagne-slip-dress.jpg';
  const accentGradient = buildGradientFromBlend(
    aestheticSlugs.map((slug) => ({ slug, percentage: 100 })),
    aesthetics
  );

  const id = makeId('col');
  const slug = `${slugify(title)}-${id.slice(-4)}`;

  if (!config.isSupabaseEnabled) {
    const record = {
      id,
      slug,
      owner_id: userId,
      is_curated: false,
      title,
      subtitle,
      description,
      cover_image: coverImage,
      aesthetic_slugs: aestheticSlugs,
      accent_gradient: accentGradient,
      created_at: new Date().toISOString(),
    };
    localStore.state.collections.unshift(record);
    productIds.forEach((product_id, position) => {
      localStore.state.collection_products.push({ collection_id: id, product_id, position });
    });
    localStore.save();
    return getCollectionByIdOrSlug(id, { id: userId });
  }

  const { error } = await supabaseAdmin.from('collections').insert({
    id,
    slug,
    owner_id: userId,
    is_curated: false,
    title,
    subtitle,
    description,
    cover_image: coverImage,
    aesthetic_slugs: aestheticSlugs,
    accent_gradient: accentGradient,
  });
  if (error) throw error;

  if (productIds.length) {
    await supabaseAdmin.from('collection_products').insert(
      productIds.map((product_id, position) => ({ collection_id: id, product_id, position }))
    );
  }
  return getCollectionByIdOrSlug(id, { id: userId });
}

export async function deleteCollection(userId, collectionId) {
  if (!config.isSupabaseEnabled) {
    const idx = localStore.state.collections.findIndex(
      (c) => c.id === collectionId && c.owner_id === userId && !c.is_curated
    );
    if (idx < 0) return false;
    localStore.state.collections.splice(idx, 1);
    localStore.state.collection_products = localStore.state.collection_products.filter(
      (cp) => cp.collection_id !== collectionId
    );
    localStore.save();
    return true;
  }
  const { error } = await supabaseAdmin
    .from('collections')
    .delete()
    .eq('id', collectionId)
    .eq('owner_id', userId)
    .eq('is_curated', false);
  if (error) throw error;
  return true;
}

export async function toggleSavedCollection(userId, collectionId) {
  if (!config.isSupabaseEnabled) {
    const idx = localStore.state.saved_collections.findIndex(
      (s) => s.user_id === userId && s.collection_id === collectionId
    );
    if (idx >= 0) {
      localStore.state.saved_collections.splice(idx, 1);
      localStore.save();
      return { isSaved: false, collectionId };
    }
    localStore.state.saved_collections.push({
      id: makeId('sc'),
      user_id: userId,
      collection_id: collectionId,
      created_at: new Date().toISOString(),
    });
    localStore.save();
    return { isSaved: true, collectionId };
  }

  const { data: existing } = await supabaseAdmin
    .from('saved_collections')
    .select('id')
    .eq('user_id', userId)
    .eq('collection_id', collectionId)
    .maybeSingle();

  if (existing) {
    await supabaseAdmin.from('saved_collections').delete().eq('id', existing.id);
    return { isSaved: false, collectionId };
  }
  await supabaseAdmin
    .from('saved_collections')
    .insert({ user_id: userId, collection_id: collectionId });
  return { isSaved: true, collectionId };
}

// ---------- Cart & Smart Vibe Cart ----------
async function ensureCartRecord(userId) {
  if (!config.isSupabaseEnabled) {
    let cart = localStore.state.carts.find((c) => c.user_id === userId);
    if (!cart) {
      const now = new Date().toISOString();
      cart = {
        id: makeId('cart'),
        user_id: userId,
        budget: 12000,
        created_at: now,
        updated_at: now,
      };
      localStore.state.carts.push(cart);
      localStore.save();
    }
    return cart;
  }

  const { data: existing } = await supabaseAdmin
    .from('carts')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (existing) return existing;

  const { data: created, error } = await supabaseAdmin
    .from('carts')
    .insert({ user_id: userId, budget: 12000 })
    .select('*')
    .single();
  if (error) throw error;
  return created;
}

export async function getUserCart(user) {
  const userId = user.id;
  const cart = await ensureCartRecord(userId);
  const { categories, aesthetics, products } = await getCatalogBase();
  const [favoriteIds, feedbackRows] = await Promise.all([
    getUserFavoritesIds(userId),
    getUserFeedbackRows(userId),
  ]);

  const productsByIdRaw = new Map(products.map((p) => [p.id, p]));
  const feedbackMap = new Map(feedbackRows.map((r) => [r.product_id, r.action]));
  const feedbackAffinity = buildFeedbackAffinity(feedbackRows, productsByIdRaw);

  const enrichedProducts = enrichProducts(products, categories, {
    blend: user.active_blend || [],
    favoriteIds,
    feedbackMap,
    feedbackAffinity,
  });
  const byId = new Map(enrichedProducts.map((p) => [p.id, p]));

  let rawItems = [];
  if (!config.isSupabaseEnabled) {
    rawItems = localStore.state.cart_items.filter((ci) => ci.cart_id === cart.id);
  } else {
    const { data } = await supabaseAdmin
      .from('cart_items')
      .select('*')
      .eq('cart_id', cart.id)
      .order('added_at', { ascending: true });
    rawItems = data || [];
  }

  const items = rawItems
    .map((ci) => {
      const product = byId.get(ci.product_id);
      if (!product) return null;
      return {
        id: ci.id,
        product_id: ci.product_id,
        quantity: Number(ci.quantity) || 1,
        is_locked: Boolean(ci.is_locked),
        slot_type: ci.slot_type || product.slot_type || 'accessory',
        matchScore: product.matchScore,
        reasons: product.reasons,
        lineTotal: roundMoney(product.price * (Number(ci.quantity) || 1)),
        product,
      };
    })
    .filter(Boolean);

  const total = roundMoney(items.reduce((sum, i) => sum + i.lineTotal, 0));
  const budget = roundMoney(Number(cart.budget ?? user.preferred_budget ?? 12000));
  const averageMatchScore = items.length
    ? Math.round(items.reduce((sum, i) => sum + i.matchScore, 0) / items.length)
    : 0;

  return {
    id: cart.id,
    budget,
    items,
    total,
    remaining: roundMoney(budget - total),
    isOverBudget: total > budget,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    averageMatchScore,
    palette: getDominantPalette(items.map((i) => i.product)),
    blendSummary: {
      blend: normalizeBlend(user.active_blend || []),
      gradient: buildGradientFromBlend(user.active_blend || [], aesthetics),
    },
  };
}

export async function updateCartBudget(user, budget) {
  const safeBudget = roundMoney(Math.max(500, Math.min(500000, Number(budget) || 12000)));
  const cart = await ensureCartRecord(user.id);

  if (!config.isSupabaseEnabled) {
    cart.budget = safeBudget;
    cart.updated_at = new Date().toISOString();
    localStore.save();
  } else {
    await supabaseAdmin.from('carts').update({ budget: safeBudget }).eq('id', cart.id);
  }
  return getUserCart(user);
}

export async function upsertCartItem(user, { productId, quantity = 1, isLocked = false }) {
  const cart = await ensureCartRecord(user.id);
  const { products } = await getCatalogBase();
  const product = products.find((p) => p.id === productId);
  if (!product) {
    const err = new Error('Product not found.');
    err.status = 404;
    throw err;
  }
  const safeQty = Math.max(1, Math.min(20, Math.floor(Number(quantity) || 1)));

  if (!config.isSupabaseEnabled) {
    const existing = localStore.state.cart_items.find(
      (ci) => ci.cart_id === cart.id && ci.product_id === productId
    );
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + safeQty);
      if (isLocked) existing.is_locked = true;
    } else {
      localStore.state.cart_items.push({
        id: makeId('ci'),
        cart_id: cart.id,
        product_id: productId,
        quantity: safeQty,
        is_locked: Boolean(isLocked),
        slot_type: product.slot_type || 'accessory',
        added_at: new Date().toISOString(),
      });
    }
    localStore.save();
    return getUserCart(user);
  }

  const { data: existing } = await supabaseAdmin
    .from('cart_items')
    .select('*')
    .eq('cart_id', cart.id)
    .eq('product_id', productId)
    .maybeSingle();

  if (existing) {
    await supabaseAdmin
      .from('cart_items')
      .update({
        quantity: Math.min(20, existing.quantity + safeQty),
        is_locked: isLocked ? true : existing.is_locked,
      })
      .eq('id', existing.id);
  } else {
    await supabaseAdmin.from('cart_items').insert({
      cart_id: cart.id,
      product_id: productId,
      quantity: safeQty,
      is_locked: Boolean(isLocked),
      slot_type: product.slot_type || 'accessory',
    });
  }
  return getUserCart(user);
}

export async function updateCartItem(user, productId, updates = {}) {
  const cart = await ensureCartRecord(user.id);
  const next = {};
  if (updates.quantity !== undefined) {
    next.quantity = Math.max(1, Math.min(20, Math.floor(Number(updates.quantity) || 1)));
  }
  if (updates.isLocked !== undefined) next.is_locked = Boolean(updates.isLocked);
  if (updates.is_locked !== undefined) next.is_locked = Boolean(updates.is_locked);

  if (!config.isSupabaseEnabled) {
    const item = localStore.state.cart_items.find(
      (ci) => ci.cart_id === cart.id && ci.product_id === productId
    );
    if (item) {
      Object.assign(item, next);
      localStore.save();
    }
    return getUserCart(user);
  }

  await supabaseAdmin
    .from('cart_items')
    .update(next)
    .eq('cart_id', cart.id)
    .eq('product_id', productId);
  return getUserCart(user);
}

export async function removeCartItem(user, productId) {
  const cart = await ensureCartRecord(user.id);
  if (!config.isSupabaseEnabled) {
    localStore.state.cart_items = localStore.state.cart_items.filter(
      (ci) => !(ci.cart_id === cart.id && ci.product_id === productId)
    );
    localStore.save();
    return getUserCart(user);
  }
  await supabaseAdmin
    .from('cart_items')
    .delete()
    .eq('cart_id', cart.id)
    .eq('product_id', productId);
  return getUserCart(user);
}

export async function clearCart(user, keepLocked = false) {
  const cart = await ensureCartRecord(user.id);
  if (!config.isSupabaseEnabled) {
    localStore.state.cart_items = localStore.state.cart_items.filter(
      (ci) => ci.cart_id !== cart.id || (keepLocked && ci.is_locked)
    );
    localStore.save();
    return getUserCart(user);
  }
  let q = supabaseAdmin.from('cart_items').delete().eq('cart_id', cart.id);
  if (keepLocked) q = q.eq('is_locked', false);
  await q;
  return getUserCart(user);
}

export async function previewSmartCart(params = {}, user = null) {
  const { categories, aesthetics, products } = await getCatalogBase();
  const catById = new Map(categories.map((c) => [c.id, c]));
  const productsWithCat = products.map((p) => ({
    ...p,
    category_slug: catById.get(p.category_id)?.slug || '',
    category_name: catById.get(p.category_id)?.name || '',
  }));

  const feedbackRows = user ? await getUserFeedbackRows(user.id) : [];
  const feedbackAffinity = buildFeedbackAffinity(
    feedbackRows,
    new Map(products.map((p) => [p.id, p]))
  );

  return buildSmartCart({
    products: productsWithCat,
    aesthetics,
    budget: params.budget ?? user?.preferred_budget ?? 12000,
    blend: params.blend?.length ? params.blend : user?.active_blend || [],
    palette: params.palette || [],
    lockedItems: params.lockedItems || [],
    preferredCategories: params.preferredCategories || user?.preferred_categories || [],
    feedbackAffinity,
    excludeIds: params.excludeIds || [],
  });
}

export async function buildAndSaveSmartCart(user, params = {}) {
  const currentCart = await getUserCart(user);
  const lockedItems = currentCart.items
    .filter((i) => i.is_locked)
    .map((i) => ({ product_id: i.product_id, quantity: i.quantity, slot_type: i.slot_type }));

  const built = await previewSmartCart(
    {
      budget: params.budget ?? currentCart.budget,
      blend: params.blend?.length ? params.blend : user.active_blend || [],
      palette: params.palette || [],
      lockedItems,
      preferredCategories: params.preferredCategories || user.preferred_categories || [],
      excludeIds: params.excludeIds || [],
    },
    user
  );

  if (!config.isSupabaseEnabled) {
    currentCartRecordUpdate(currentCart.id, built.budget);
    localStore.state.cart_items = localStore.state.cart_items.filter(
      (ci) => ci.cart_id !== currentCart.id
    );
    const now = new Date().toISOString();
    for (const item of built.items) {
      localStore.state.cart_items.push({
        id: makeId('ci'),
        cart_id: currentCart.id,
        product_id: item.product_id,
        quantity: item.quantity,
        is_locked: Boolean(item.is_locked),
        slot_type: item.slot_type,
        added_at: now,
      });
    }
    localStore.save();
    return getUserCart(user);
  }

  await supabaseAdmin.from('carts').update({ budget: built.budget }).eq('id', currentCart.id);
  await supabaseAdmin.from('cart_items').delete().eq('cart_id', currentCart.id);
  if (built.items.length) {
    await supabaseAdmin.from('cart_items').insert(
      built.items.map((item) => ({
        cart_id: currentCart.id,
        product_id: item.product_id,
        quantity: item.quantity,
        is_locked: Boolean(item.is_locked),
        slot_type: item.slot_type,
      }))
    );
  }
  return getUserCart(user);
}

function currentCartRecordUpdate(cartId, budget) {
  const rec = localStore.state.carts.find((c) => c.id === cartId);
  if (rec) {
    rec.budget = budget;
    rec.updated_at = new Date().toISOString();
  }
}

// ---------- Discovery Swipe Deck ----------
export async function getDiscoveryDeck(user = null, blendParam = []) {
  const { categories, products } = await getCatalogBase();
  const userId = user?.id || null;
  const [favoriteIds, feedbackRows] = await Promise.all([
    getUserFavoritesIds(userId),
    getUserFeedbackRows(userId),
  ]);

  const productsById = new Map(products.map((p) => [p.id, p]));
  const feedbackMap = new Map(feedbackRows.map((r) => [r.product_id, r.action]));
  const feedbackAffinity = buildFeedbackAffinity(feedbackRows, productsById);
  const blend = blendParam.length ? blendParam : user?.active_blend || [];

  const enriched = enrichProducts(products, categories, {
    blend,
    favoriteIds,
    feedbackMap,
    feedbackAffinity,
  });

  // Put unseen cards first, ranked by personalized match score
  const unseen = enriched
    .filter((p) => !feedbackMap.has(p.id))
    .sort((a, b) => b.matchScore - a.matchScore);
  const seen = enriched
    .filter((p) => feedbackMap.has(p.id) && feedbackMap.get(p.id) !== 'skip')
    .sort((a, b) => b.matchScore - a.matchScore);

  const deck = unseen.length ? unseen : seen.length ? seen : enriched;
  const stats = {
    loved: feedbackRows.filter((r) => r.action === 'love').length,
    skipped: feedbackRows.filter((r) => r.action === 'skip').length,
    moreLikeThis: feedbackRows.filter((r) => r.action === 'more_like_this').length,
    totalReviewed: feedbackRows.length,
    topAesthetics: Object.entries(feedbackAffinity)
      .filter(([, v]) => v > 0.1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([slug, score]) => ({ slug, score: Math.round(score * 100) })),
  };

  return { deck: deck.slice(0, 20), stats };
}

export async function recordDiscoveryFeedback(userId, productId, action) {
  const validActions = new Set(['love', 'skip', 'more_like_this']);
  if (!validActions.has(action)) {
    const err = new Error('Invalid discovery action.');
    err.status = 400;
    throw err;
  }

  if (!config.isSupabaseEnabled) {
    const existing = localStore.state.discovery_feedback.find(
      (f) => f.user_id === userId && f.product_id === productId
    );
    if (existing) {
      existing.action = action;
      existing.created_at = new Date().toISOString();
    } else {
      localStore.state.discovery_feedback.push({
        id: makeId('fb'),
        user_id: userId,
        product_id: productId,
        action,
        created_at: new Date().toISOString(),
      });
    }
    // Loving a product in discovery also adds it to favorites for delight
    if (action === 'love') {
      const hasFav = localStore.state.favorites.some(
        (f) => f.user_id === userId && f.product_id === productId
      );
      if (!hasFav) {
        localStore.state.favorites.push({
          id: makeId('fav'),
          user_id: userId,
          product_id: productId,
          created_at: new Date().toISOString(),
        });
      }
    }
    localStore.save();
    return { productId, action };
  }

  await supabaseAdmin.from('discovery_feedback').upsert(
    { user_id: userId, product_id: productId, action },
    { onConflict: 'user_id,product_id' }
  );
  if (action === 'love') {
    await supabaseAdmin
      .from('favorites')
      .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' });
  }
  return { productId, action };
}

// ---------- Orders & Checkout ----------
const FREE_SHIPPING_THRESHOLD_INR = 2999;
const FLAT_SHIPPING_FEE_INR = 149;
const GST_RATE = 0.05; // 5% GST on apparel in India

function makeOrderNumber() {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const seq = String(Date.now()).slice(-4);
  return `VBY-${year}-${rand}${seq}`;
}

export function computeOrderTotals(subtotal) {
  const safeSub = roundMoney(Math.max(0, subtotal));
  const shippingFee = safeSub === 0 || safeSub >= FREE_SHIPPING_THRESHOLD_INR ? 0 : FLAT_SHIPPING_FEE_INR;
  const taxAmount = roundMoney(safeSub * GST_RATE);
  const total = roundMoney(safeSub + shippingFee + taxAmount);
  return { subtotal: safeSub, shippingFee, taxAmount, total };
}

export async function createOrderFromCart(user, payload = {}) {
  const cart = await getUserCart(user);
  if (!cart.items || cart.items.length === 0) {
    const err = new Error('Your cart is empty. Add items before checking out.');
    err.status = 400;
    throw err;
  }

  const shippingName = String(payload.shippingName || '').trim();
  const shippingEmail = String(payload.shippingEmail || user.email || '').trim();
  const shippingPhone = String(payload.shippingPhone || '').trim();
  const shippingAddress = String(payload.shippingAddress || '').trim();
  const shippingCity = String(payload.shippingCity || '').trim();
  const shippingState = String(payload.shippingState || '').trim();
  const shippingPincode = String(payload.shippingPincode || '').trim();
  const paymentMethod = String(payload.paymentMethod || 'upi').toLowerCase();
  const notes = String(payload.notes || '').trim().slice(0, 300);

  if (!shippingName || !shippingEmail || !shippingPhone || !shippingAddress || !shippingCity || !shippingState || !shippingPincode) {
    const err = new Error('Please fill in all required shipping details.');
    err.status = 400;
    throw err;
  }
  if (!/^\d{6}$/.test(shippingPincode)) {
    const err = new Error('Please enter a valid 6-digit Indian PIN code.');
    err.status = 400;
    throw err;
  }
  if (!['upi', 'card', 'cod'].includes(paymentMethod)) {
    const err = new Error('Please choose a valid payment method (UPI, Card, or COD).');
    err.status = 400;
    throw err;
  }

  const totals = computeOrderTotals(cart.total);
  const orderNumber = makeOrderNumber();
  const paymentStatus = paymentMethod === 'cod' ? 'pending' : 'paid';
  const paymentReference =
    paymentMethod === 'upi'
      ? `UPI-${String(payload.upiId || 'demo@upi').slice(0, 28)}`
      : paymentMethod === 'card'
        ? `CARD-••••${String(payload.cardLast4 || '4242').slice(-4)}`
        : 'CASH-ON-DELIVERY';

  const estDate = new Date();
  estDate.setDate(estDate.getDate() + 4);
  const estimatedDelivery = estDate.toISOString().slice(0, 10);

  const itemSnapshots = cart.items.map((ci) => ({
    product_id: ci.product_id,
    product_name: ci.product.name,
    product_slug: ci.product.slug,
    product_image: ci.product.image_url,
    brand: ci.product.brand || '',
    slot_type: ci.slot_type || ci.product.slot_type || '',
    unit_price: roundMoney(ci.product.price),
    quantity: Number(ci.quantity) || 1,
    line_total: roundMoney(ci.product.price * (Number(ci.quantity) || 1)),
  }));

  if (!config.isSupabaseEnabled) {
    const now = new Date().toISOString();
    const order = {
      id: makeId('ord'),
      order_number: orderNumber,
      user_id: user.id,
      status: 'confirmed',
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      payment_reference: paymentReference,
      subtotal: totals.subtotal,
      shipping_fee: totals.shippingFee,
      tax_amount: totals.taxAmount,
      total: totals.total,
      currency: 'INR',
      shipping_name: shippingName,
      shipping_email: shippingEmail,
      shipping_phone: shippingPhone,
      shipping_address: shippingAddress,
      shipping_city: shippingCity,
      shipping_state: shippingState,
      shipping_pincode: shippingPincode,
      notes,
      estimated_delivery: estimatedDelivery,
      created_at: now,
      updated_at: now,
    };
    if (!Array.isArray(localStore.state.orders)) localStore.state.orders = [];
    if (!Array.isArray(localStore.state.order_items)) localStore.state.order_items = [];
    localStore.state.orders.unshift(order);
    const items = itemSnapshots.map((s) => ({ id: makeId('oi'), order_id: order.id, ...s }));
    localStore.state.order_items.push(...items);
    localStore.save();
    await clearCart(user, false);
    return { ...order, items };
  }

  const { data: order, error: orderErr } = await supabaseAdmin
    .from('orders')
    .insert({
      order_number: orderNumber,
      user_id: user.id,
      status: 'confirmed',
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      payment_reference: paymentReference,
      subtotal: totals.subtotal,
      shipping_fee: totals.shippingFee,
      tax_amount: totals.taxAmount,
      total: totals.total,
      currency: 'INR',
      shipping_name: shippingName,
      shipping_email: shippingEmail,
      shipping_phone: shippingPhone,
      shipping_address: shippingAddress,
      shipping_city: shippingCity,
      shipping_state: shippingState,
      shipping_pincode: shippingPincode,
      notes,
      estimated_delivery: estimatedDelivery,
    })
    .select('*')
    .single();
  if (orderErr) throw orderErr;

  const { data: insertedItems, error: itemsErr } = await supabaseAdmin
    .from('order_items')
    .insert(itemSnapshots.map((s) => ({ order_id: order.id, ...s })))
    .select('*');
  if (itemsErr) throw itemsErr;

  await clearCart(user, false);
  return { ...order, items: insertedItems || [] };
}

export async function listOrders(userId) {
  if (!config.isSupabaseEnabled) {
    const orders = (localStore.state.orders || [])
      .filter((o) => o.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const allItems = localStore.state.order_items || [];
    return orders.map((o) => ({
      ...o,
      items: allItems.filter((i) => i.order_id === o.id),
    }));
  }

  const { data: orders, error } = await supabaseAdmin
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!orders?.length) return [];

  const orderIds = orders.map((o) => o.id);
  const { data: items } = await supabaseAdmin
    .from('order_items')
    .select('*')
    .in('order_id', orderIds);

  const byOrder = new Map();
  for (const item of items || []) {
    if (!byOrder.has(item.order_id)) byOrder.set(item.order_id, []);
    byOrder.get(item.order_id).push(item);
  }
  return orders.map((o) => ({ ...o, items: byOrder.get(o.id) || [] }));
}

export async function getOrderById(userId, orderId) {
  const all = await listOrders(userId);
  return all.find((o) => o.id === orderId || o.order_number === orderId) || null;
}
