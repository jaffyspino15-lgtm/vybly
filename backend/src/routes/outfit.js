import express from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { getCatalogBase, getUserFeedbackRows } from '../services/dataService.js';
import {
  buildFeedbackAffinity,
  buildSmartOutfit,
  computeVibeScore,
} from '../services/recommendationService.js';
import { safeJsonParse } from '../utils/helpers.js';

const router = express.Router();

router.post('/build', optionalAuth, async (req, res, next) => {
  try {
    const { categories, aesthetics, products } = await getCatalogBase();
    const catById = new Map(categories.map((c) => [c.id, c]));
    const enrichedProducts = products.map((p) => ({
      ...p,
      category_name: catById.get(p.category_id)?.name || '',
      category_slug: catById.get(p.category_id)?.slug || '',
    }));

    const feedbackRows = req.user ? await getUserFeedbackRows(req.user.id) : [];
    const feedbackAffinity = buildFeedbackAffinity(
      feedbackRows,
      new Map(products.map((p) => [p.id, p]))
    );

    const body = req.body || {};
    const blend = Array.isArray(body.blend) && body.blend.length
      ? body.blend
      : req.user?.active_blend || [];

    const outfit = buildSmartOutfit({
      products: enrichedProducts,
      aesthetics,
      mode: body.mode === 'separates' ? 'separates' : 'dress',
      budget: body.budget ?? 12000,
      blend,
      palette: Array.isArray(body.palette) ? body.palette : [],
      lockedSlots: body.lockedSlots && typeof body.lockedSlots === 'object' ? body.lockedSlots : {},
      excludeIds: Array.isArray(body.excludeIds) ? body.excludeIds : [],
      includeOuterwear: Boolean(body.includeOuterwear),
      includeAccessory: body.includeAccessory !== false,
      feedbackAffinity,
    });

    res.json({ outfit });
  } catch (err) {
    next(err);
  }
});

router.get('/alternatives/:slot', optionalAuth, async (req, res, next) => {
  try {
    const slot = String(req.params.slot || '').toLowerCase();
    const { categories, products } = await getCatalogBase();
    const catById = new Map(categories.map((c) => [c.id, c]));

    const blend = req.query.blend ? safeJsonParse(String(req.query.blend), []) : req.user?.active_blend || [];
    const currentId = req.query.currentId ? String(req.query.currentId) : null;

    const feedbackRows = req.user ? await getUserFeedbackRows(req.user.id) : [];
    const feedbackAffinity = buildFeedbackAffinity(
      feedbackRows,
      new Map(products.map((p) => [p.id, p]))
    );

    const items = products
      .filter((p) => (p.slot_type || 'accessory') === slot && p.id !== currentId)
      .map((p) => {
        const score = computeVibeScore(p, {
          blend: Array.isArray(blend) ? blend : [],
          feedbackAffinity,
        });
        return {
          ...p,
          category_name: catById.get(p.category_id)?.name || '',
          category_slug: catById.get(p.category_id)?.slug || '',
          matchScore: score.matchScore,
          reasons: score.reasons,
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore || a.price - b.price);

    res.json({ slot, alternatives: items });
  } catch (err) {
    next(err);
  }
});

export default router;
