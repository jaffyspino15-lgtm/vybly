import express from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { getCatalogBase, getProductByIdOrSlug, listProducts } from '../services/dataService.js';
import { safeJsonParse } from '../utils/helpers.js';

const router = express.Router();

function parseBlendParam(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  const str = String(raw).trim();
  if (str.startsWith('[')) {
    const parsed = safeJsonParse(str, []);
    return Array.isArray(parsed) ? parsed : [];
  }
  return str
    .split(',')
    .map((part) => {
      const [slug, pct] = part.split(':');
      return { slug: (slug || '').trim(), percentage: Number(pct) || 100 };
    })
    .filter((entry) => entry.slug);
}

function parsePaletteParam(raw) {
  if (!raw) return [];
  return String(raw)
    .split(',')
    .map((hex) => hex.trim())
    .filter((hex) => /^#?[0-9a-fA-F]{3,6}$/.test(hex))
    .map((hex) => (hex.startsWith('#') ? hex.toUpperCase() : `#${hex.toUpperCase()}`));
}

router.get('/catalog/meta', async (_req, res, next) => {
  try {
    const base = await getCatalogBase();
    res.json(base);
  } catch (err) {
    next(err);
  }
});

router.get('/products', optionalAuth, async (req, res, next) => {
  try {
    const result = await listProducts(
      {
        search: req.query.search,
        category: req.query.category,
        aesthetic: req.query.aesthetic,
        slot: req.query.slot,
        featured: req.query.featured,
        minPrice: req.query.minPrice,
        maxPrice: req.query.maxPrice,
        sort: req.query.sort,
        blend: parseBlendParam(req.query.blend),
        palette: parsePaletteParam(req.query.palette),
      },
      req.user
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/products/:idOrSlug', optionalAuth, async (req, res, next) => {
  try {
    const result = await getProductByIdOrSlug(req.params.idOrSlug, req.user);
    if (!result) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
