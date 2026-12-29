import crypto from 'crypto';

export function makeId(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function safeJsonParse(str, fallback = null) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function normalizeBlend(rawBlend) {
  if (!Array.isArray(rawBlend) || rawBlend.length === 0) return [];
  const valid = rawBlend
    .filter((item) => item && typeof item.slug === 'string' && Number(item.percentage) >= 0)
    .slice(0, 3)
    .map((item) => ({ slug: item.slug.trim().toLowerCase(), percentage: Number(item.percentage) }));

  if (valid.length === 0) return [];
  const total = valid.reduce((sum, item) => sum + item.percentage, 0);
  if (total <= 0) {
    const equal = Math.floor(100 / valid.length);
    return valid.map((item, i) => ({
      slug: item.slug,
      percentage: i === 0 ? 100 - equal * (valid.length - 1) : equal,
    }));
  }
  const scaled = valid.map((item) => ({
    slug: item.slug,
    percentage: Math.round((item.percentage / total) * 100),
  }));
  const diff = 100 - scaled.reduce((sum, item) => sum + item.percentage, 0);
  if (diff !== 0 && scaled.length > 0) {
    scaled[0].percentage = Math.max(0, scaled[0].percentage + diff);
  }
  return scaled.filter((item) => item.percentage > 0);
}
