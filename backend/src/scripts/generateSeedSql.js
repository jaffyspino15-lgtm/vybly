import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CATEGORIES, AESTHETICS, PRODUCTS, COLLECTIONS } from '../data/seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../../../supabase/seed.sql');

const esc = (s) => `'${String(s ?? '').replace(/'/g, "''")}'`;
const arr = (a) => `ARRAY[${(a || []).map(esc).join(', ')}]::text[]`;

const lines = [
  '-- ============================================================================',
  '-- VYBLY Canonical Seed Data (generated from backend/src/data/seedData.js)',
  '-- Run after supabase/migrations/001_initial_schema.sql',
  '-- ============================================================================',
  '',
  '-- Categories',
];

for (const c of CATEGORIES) {
  lines.push(
    `insert into public.categories (id, slug, name, description, icon, sort_order) values (${esc(c.id)}, ${esc(c.slug)}, ${esc(c.name)}, ${esc(c.description)}, ${esc(c.icon)}, ${c.sort_order}) on conflict (id) do update set name = excluded.name, description = excluded.description, icon = excluded.icon, sort_order = excluded.sort_order;`
  );
}

lines.push('', '-- Aesthetic Tags');
for (const a of AESTHETICS) {
  lines.push(
    `insert into public.aesthetic_tags (id, slug, name, tagline, description, accent_hex, secondary_hex, gradient_css, preview_emoji, sort_order) values (${esc(a.id)}, ${esc(a.slug)}, ${esc(a.name)}, ${esc(a.tagline)}, ${esc(a.description)}, ${esc(a.accent_hex)}, ${esc(a.secondary_hex)}, ${esc(a.gradient_css)}, ${esc(a.preview_emoji)}, ${a.sort_order}) on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, accent_hex = excluded.accent_hex, secondary_hex = excluded.secondary_hex, gradient_css = excluded.gradient_css, preview_emoji = excluded.preview_emoji;`
  );
}

const aesIdBySlug = new Map(AESTHETICS.map((a) => [a.slug, a.id]));

lines.push('', '-- Products');
for (const p of PRODUCTS) {
  lines.push(
    `insert into public.products (id, slug, name, brand, category_id, slot_type, price, description, image_url, palette, primary_color, icon_key, materials, rating, reviews_count, in_stock, is_featured) values (${esc(p.id)}, ${esc(p.slug)}, ${esc(p.name)}, ${esc(p.brand)}, ${esc(p.category_id)}, ${esc(p.slot_type)}, ${p.price}, ${esc(p.description)}, ${esc(p.image_url)}, ${arr(p.palette)}, ${esc(p.primary_color)}, ${esc(p.icon_key)}, ${arr(p.materials)}, ${p.rating}, ${p.reviews_count}, true, ${Boolean(p.is_featured)}) on conflict (id) do update set name = excluded.name, price = excluded.price, description = excluded.description, image_url = excluded.image_url, palette = excluded.palette, is_featured = excluded.is_featured;`
  );
}

lines.push('', '-- Product <-> Aesthetic Tags');
for (const p of PRODUCTS) {
  for (const [slug, w] of Object.entries(p.tags || {})) {
    const aid = aesIdBySlug.get(slug);
    if (!aid) continue;
    lines.push(
      `insert into public.product_aesthetic_tags (product_id, aesthetic_tag_id, weight) values (${esc(p.id)}, ${esc(aid)}, ${Number(w).toFixed(3)}) on conflict (product_id, aesthetic_tag_id) do update set weight = excluded.weight;`
    );
  }
}

lines.push('', '-- Curated Collections');
for (const col of COLLECTIONS) {
  lines.push(
    `insert into public.collections (id, slug, owner_id, is_curated, title, subtitle, description, cover_image, aesthetic_slugs, accent_gradient) values (${esc(col.id)}, ${esc(col.slug)}, null, true, ${esc(col.title)}, ${esc(col.subtitle)}, ${esc(col.description)}, ${esc(col.cover_image)}, ${arr(col.aesthetic_slugs)}, ${esc(col.accent_gradient)}) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, description = excluded.description, cover_image = excluded.cover_image;`
  );
  (col.product_ids || []).forEach((pid, idx) => {
    lines.push(
      `insert into public.collection_products (collection_id, product_id, position) values (${esc(col.id)}, ${esc(pid)}, ${idx}) on conflict (collection_id, product_id) do update set position = excluded.position;`
    );
  });
}

fs.writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
console.log(`Generated ${outPath} (${lines.length} lines)`);
