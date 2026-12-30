import { blendHexColors, paletteSimilarity } from '../utils/colorUtils.js';
import { normalizeBlend, roundMoney } from '../utils/helpers.js';

const AESTHETIC_LABELS = {
  cozy: 'Cozy',
  cyberpunk: 'Edgy',
  minimalist: 'Minimalist',
  cottagecore: 'Romantic',
  y2k: 'Y2K',
  'dark-academia': 'Classic',
  'soft-girl': 'Soft Girl',
  futuristic: 'Sculptural',
  vintage: 'Vintage',
  scandinavian: 'Nordic',
};

export function buildGradientFromBlend(blend, aesthetics = []) {
  const normalized = normalizeBlend(blend);
  if (!normalized.length) {
    return 'linear-gradient(135deg, #FCE4EC 0%, #E8D5F0 100%)';
  }
  const bySlug = new Map(aesthetics.map((a) => [a.slug, a]));
  const colors = normalized
    .map((entry) => bySlug.get(entry.slug)?.accent_hex)
    .filter(Boolean);

  if (colors.length === 1) {
    const secondary = bySlug.get(normalized[0].slug)?.secondary_hex || '#FAF7FF';
    return `linear-gradient(135deg, ${colors[0]} 0%, ${secondary} 100%)`;
  }
  if (colors.length === 2) {
    return `linear-gradient(135deg, ${colors[0]} 0%, ${colors[1]} 100%)`;
  }
  return `linear-gradient(135deg, ${colors[0]} 0%, ${colors[1]} 50%, ${colors[2]} 100%)`;
}

export function extractPaletteFromBlend(blend, aesthetics = []) {
  const normalized = normalizeBlend(blend);
  const bySlug = new Map(aesthetics.map((a) => [a.slug, a]));
  if (!normalized.length) return ['#C4B5FD', '#FBCFE8', '#BAE6FD'];

  const swatches = [];
  for (const entry of normalized) {
    const aes = bySlug.get(entry.slug);
    if (!aes) continue;
    swatches.push(aes.accent_hex);
    if (swatches.length < 4 && aes.secondary_hex) {
      swatches.push(aes.secondary_hex);
    }
  }
  return [...new Set(swatches)].slice(0, 4);
}

export function computeVibeScore(product, options = {}) {
  const {
    blend = [],
    palette = [],
    feedbackAffinity = {},
    productFeedback = null,
  } = options;

  const normalizedBlend = normalizeBlend(blend);
  const tags = product.tags || {};

  let tagScore = 0.65;
  const matchedTags = [];
  const reasons = [];

  if (normalizedBlend.length > 0) {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const item of normalizedBlend) {
      const affinity = Number(tags[item.slug] || 0);
      const w = item.percentage / 100;
      weightedSum += affinity * w;
      totalWeight += w;
      if (affinity >= 0.6) {
        matchedTags.push(item.slug);
      }
    }
    tagScore = totalWeight > 0 ? weightedSum / totalWeight : 0;

    if (matchedTags.length > 0) {
      const topLabels = matchedTags
        .slice(0, 2)
        .map((s) => AESTHETIC_LABELS[s] || s)
        .join(' × ');
      reasons.push(`Matches ${topLabels}`);
    }
  } else if (product.is_featured) {
    tagScore = 0.78;
    reasons.push('Curator favorite');
  }

  let paletteScore = 0.6;
  const hasPalette = Array.isArray(palette) && palette.length > 0;
  if (hasPalette) {
    paletteScore = paletteSimilarity(palette, product.palette || [product.primary_color]);
    if (paletteScore >= 0.72) {
      reasons.push('Harmonizes with your palette');
    }
  }

  // Personalization boost from swipe feedback
  let feedbackBoost = 0;
  const affinityKeys = Object.keys(feedbackAffinity);
  if (affinityKeys.length > 0) {
    let boost = 0;
    for (const [slug, val] of Object.entries(feedbackAffinity)) {
      boost += (Number(tags[slug] || 0) * Number(val)) * 0.08;
    }
    feedbackBoost = Math.max(-0.14, Math.min(0.16, boost));
    if (feedbackBoost > 0.06) {
      reasons.push('Tuned to your likes');
    }
  }

  if (productFeedback === 'love' || productFeedback === 'more_like_this') {
    feedbackBoost += 0.08;
  } else if (productFeedback === 'skip') {
    feedbackBoost -= 0.25;
  }

  let combined;
  if (normalizedBlend.length > 0 && hasPalette) {
    combined = tagScore * 0.62 + paletteScore * 0.38 + feedbackBoost;
  } else if (hasPalette) {
    combined = paletteScore * 0.75 + tagScore * 0.25 + feedbackBoost;
  } else {
    combined = tagScore + feedbackBoost;
  }

  // Slight quality bump from ratings
  const ratingBonus = ((Number(product.rating) || 4.7) - 4.5) * 0.08;
  const matchScore = Math.max(12, Math.min(99, Math.round((combined + ratingBonus) * 100)));

  if (!reasons.length && normalizedBlend.length > 0) {
    reasons.push('Complementary contrast piece');
  }

  return {
    matchScore,
    matchedTags,
    reasons: reasons.slice(0, 2),
  };
}

export function buildFeedbackAffinity(feedbackRows = [], productsById = new Map()) {
  const affinity = {};
  for (const row of feedbackRows) {
    const product = productsById.get(row.product_id);
    if (!product || !product.tags) continue;
    const delta =
      row.action === 'more_like_this' ? 1.4 : row.action === 'love' ? 1.0 : -0.7;
    for (const [slug, weight] of Object.entries(product.tags)) {
      if (weight >= 0.5) {
        affinity[slug] = (affinity[slug] || 0) + delta * weight;
      }
    }
  }
  // Normalize into [-1, 1]
  const maxAbs = Math.max(1, ...Object.values(affinity).map((v) => Math.abs(v)));
  const normalized = {};
  for (const [slug, val] of Object.entries(affinity)) {
    normalized[slug] = val / maxAbs;
  }
  return normalized;
}

export function getDominantPalette(products = []) {
  if (!products.length) return ['#C4B5FD', '#FBCFE8', '#BAE6FD'];
  const weighted = [];
  const counts = new Map();
  for (const p of products) {
    const colors = Array.isArray(p.palette) && p.palette.length ? p.palette : [p.primary_color];
    for (const hex of colors) {
      if (!hex) continue;
      const upper = hex.toUpperCase();
      counts.set(upper, (counts.get(upper) || 0) + 1);
      weighted.push({ hex: upper, weight: 1 });
    }
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([hex]) => hex);
  if (top.length < 3 && weighted.length) {
    top.push(blendHexColors(weighted));
  }
  return [...new Set(top)].slice(0, 4);
}

const DEFAULT_SLOT_ORDER = ['dress', 'shoes', 'bag', 'jewelry', 'accessory', 'outerwear'];

const OUTFIT_SLOT_CONFIG = {
  dress: ['dress', 'shoes', 'bag', 'jewelry', 'accessory', 'outerwear'],
  separates: ['top', 'bottom', 'shoes', 'bag', 'jewelry', 'accessory', 'outerwear'],
};

export function buildSmartOutfit({
  products = [],
  aesthetics = [],
  mode = 'dress', // 'dress' | 'separates'
  budget = 14000,
  blend = [],
  palette = [],
  lockedSlots = {},
  excludeIds = [],
  includeOuterwear = false,
  includeAccessory = true,
  feedbackAffinity = {},
}) {
  const safeMode = mode === 'separates' ? 'separates' : 'dress';
  const safeBudget = Math.max(2500, Number(budget) || 14000);
  const normalizedBlend = normalizeBlend(blend);
  const excludedSet = new Set(Array.isArray(excludeIds) ? excludeIds : []);
  const productsById = new Map(products.map((p) => [p.id, p]));

  const baseSlots = OUTFIT_SLOT_CONFIG[safeMode].filter((s) => {
    if (s === 'outerwear') return Boolean(includeOuterwear);
    if (s === 'accessory') return includeAccessory !== false;
    return true;
  });

  // Score all products for the vibe + palette
  const scoredBySlot = new Map();
  const minPriceBySlot = new Map();
  for (const p of products) {
    if (p.in_stock === false) continue;
    const slot = p.slot_type || 'accessory';
    const price = Number(p.price) || 0;
    if (!minPriceBySlot.has(slot) || price < minPriceBySlot.get(slot)) {
      minPriceBySlot.set(slot, price);
    }
    const score = computeVibeScore(p, { blend: normalizedBlend, palette, feedbackAffinity });
    const entry = {
      product: p,
      matchScore: score.matchScore,
      reasons: score.reasons,
      matchedTags: score.matchedTags,
    };
    if (!scoredBySlot.has(slot)) scoredBySlot.set(slot, []);
    scoredBySlot.get(slot).push(entry);
  }
  for (const list of scoredBySlot.values()) {
    list.sort((a, b) => b.matchScore - a.matchScore || a.product.price - b.product.price);
  }

  const outfitSlots = {};
  const usedIds = new Set();
  let runningTotal = 0;

  // 1. Honor locked slots first
  for (const slot of baseSlots) {
    const lockedId = lockedSlots?.[slot];
    if (!lockedId) continue;
    const p = productsById.get(lockedId);
    if (!p) continue;
    const score = computeVibeScore(p, { blend: normalizedBlend, palette, feedbackAffinity });
    outfitSlots[slot] = {
      slot,
      locked: true,
      matchScore: score.matchScore,
      reasons: score.reasons,
      product: p,
    };
    usedIds.add(p.id);
    runningTotal = roundMoney(runningTotal + Number(p.price));
  }

  // 2. Pick best vibe-matched item for each unlocked slot using real per-slot minimum reserves
  const remainingSlots = baseSlots.filter((s) => !outfitSlots[s]);
  for (let i = 0; i < remainingSlots.length; i++) {
    const slot = remainingSlots[i];
    const pool = (scoredBySlot.get(slot) || []).filter(
      (c) => !usedIds.has(c.product.id) && !excludedSet.has(c.product.id)
    );
    const fallbackPool = (scoredBySlot.get(slot) || []).filter((c) => !usedIds.has(c.product.id));
    const candidates = pool.length ? pool : fallbackPool;
    if (!candidates.length) continue;

    const remainingBudget = roundMoney(safeBudget - runningTotal);
    const minReserve = remainingSlots
      .slice(i + 1)
      .reduce((sum, s) => sum + (minPriceBySlot.get(s) || 1200), 0);
    const maxForSlot = Math.max(minPriceBySlot.get(slot) || 1200, remainingBudget - minReserve);

    // Prefer highest-scoring item that leaves room for remaining slots
    let pick = candidates.find((c) => Number(c.product.price) <= maxForSlot);
    if (!pick) pick = candidates.find((c) => Number(c.product.price) <= remainingBudget);
    if (!pick) {
      pick = [...candidates].sort((a, b) => a.product.price - b.product.price || b.matchScore - a.matchScore)[0];
    }

    outfitSlots[slot] = {
      slot,
      locked: false,
      matchScore: pick.matchScore,
      reasons: pick.reasons,
      product: pick.product,
    };
    usedIds.add(pick.product.id);
    runningTotal = roundMoney(runningTotal + Number(pick.product.price));
  }

  const orderedItems = baseSlots.map((slot) => outfitSlots[slot]).filter(Boolean);
  const averageMatchScore = orderedItems.length
    ? Math.round(orderedItems.reduce((sum, i) => sum + i.matchScore, 0) / orderedItems.length)
    : 0;

  return {
    mode: safeMode,
    includeOuterwear: Boolean(includeOuterwear),
    includeAccessory: includeAccessory !== false,
    slots: orderedItems,
    budget: safeBudget,
    total: roundMoney(runningTotal),
    remaining: roundMoney(safeBudget - runningTotal),
    isOverBudget: runningTotal > safeBudget,
    averageMatchScore,
    palette: getDominantPalette(orderedItems.map((i) => i.product)),
    blendSummary: {
      blend: normalizedBlend,
      gradient: buildGradientFromBlend(normalizedBlend, aesthetics),
    },
  };
}

export function buildSmartCart({
  products = [],
  aesthetics = [],
  budget = 12000,
  blend = [],
  palette = [],
  lockedItems = [],
  preferredCategories = [],
  feedbackAffinity = {},
  excludeIds = [],
}) {
  const safeBudget = Math.max(500, Number(budget) || 12000);
  const normalizedBlend = normalizeBlend(blend);
  const excludedSet = new Set(excludeIds);

  const productsById = new Map(products.map((p) => [p.id, p]));
  const selectedItems = [];
  const usedProductIds = new Set();
  const filledSlots = new Set();
  let runningTotal = 0;

  // 1. Always preserve locked items
  for (const locked of lockedItems) {
    const product = productsById.get(locked.product_id || locked.id);
    if (!product) continue;
    const quantity = Math.max(1, Number(locked.quantity) || 1);
    const score = computeVibeScore(product, { blend: normalizedBlend, palette, feedbackAffinity });
    selectedItems.push({
      product_id: product.id,
      quantity,
      is_locked: true,
      slot_type: locked.slot_type || product.slot_type || 'accessory',
      matchScore: score.matchScore,
      reasons: score.reasons,
      product,
    });
    usedProductIds.add(product.id);
    if (product.slot_type) filledSlots.add(product.slot_type);
    runningTotal += Number(product.price) * quantity;
  }

  let remaining = roundMoney(safeBudget - runningTotal);

  // Score all remaining candidate products
  const candidates = products
    .filter((p) => !usedProductIds.has(p.id) && !excludedSet.has(p.id) && p.in_stock !== false)
    .map((p) => {
      const score = computeVibeScore(p, { blend: normalizedBlend, palette, feedbackAffinity });
      const categoryBonus =
        preferredCategories.length > 0 && preferredCategories.includes(p.category_slug || p.category_id)
          ? 6
          : 0;
      return {
        product: p,
        matchScore: score.matchScore,
        effectiveScore: score.matchScore + categoryBonus,
        reasons: score.reasons,
      };
    })
    .sort((a, b) => b.effectiveScore - a.effectiveScore || a.product.price - b.product.price);

  // 2. First pass: fill distinct lifestyle slots for a balanced setup
  for (const slot of DEFAULT_SLOT_ORDER) {
    if (filledSlots.has(slot)) continue;
    if (remaining <= 0) break;

    const match = candidates.find(
      (c) =>
        !usedProductIds.has(c.product.id) &&
        c.product.slot_type === slot &&
        Number(c.product.price) <= remaining
    );

    if (match) {
      selectedItems.push({
        product_id: match.product.id,
        quantity: 1,
        is_locked: false,
        slot_type: slot,
        matchScore: match.matchScore,
        reasons: match.reasons,
        product: match.product,
      });
      usedProductIds.add(match.product.id);
      filledSlots.add(slot);
      runningTotal = roundMoney(runningTotal + Number(match.product.price));
      remaining = roundMoney(safeBudget - runningTotal);
    }
  }

  // 3. Second pass: if plenty of budget remains, add top-scoring bonus pieces up to 6 items
  for (const c of candidates) {
    if (selectedItems.length >= 6) break;
    if (remaining < 700) break;
    if (usedProductIds.has(c.product.id)) continue;
    if (Number(c.product.price) <= remaining) {
      selectedItems.push({
        product_id: c.product.id,
        quantity: 1,
        is_locked: false,
        slot_type: c.product.slot_type || 'accessory',
        matchScore: c.matchScore,
        reasons: c.reasons,
        product: c.product,
      });
      usedProductIds.add(c.product.id);
      runningTotal = roundMoney(runningTotal + Number(c.product.price));
      remaining = roundMoney(safeBudget - runningTotal);
    }
  }

  const averageMatchScore = selectedItems.length
    ? Math.round(selectedItems.reduce((sum, i) => sum + i.matchScore, 0) / selectedItems.length)
    : 0;

  return {
    items: selectedItems,
    budget: safeBudget,
    total: roundMoney(runningTotal),
    remaining: roundMoney(safeBudget - runningTotal),
    isOverBudget: runningTotal > safeBudget,
    averageMatchScore,
    palette: getDominantPalette(selectedItems.map((i) => i.product)),
    blendSummary: {
      blend: normalizedBlend,
      gradient: buildGradientFromBlend(normalizedBlend, aesthetics),
    },
  };
}
