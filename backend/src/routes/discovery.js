import express from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { getDiscoveryDeck, recordDiscoveryFeedback } from '../services/dataService.js';
import { safeJsonParse } from '../utils/helpers.js';

const router = express.Router();

router.get('/deck', optionalAuth, async (req, res, next) => {
  try {
    const blend = req.query.blend ? safeJsonParse(String(req.query.blend), []) : [];
    const result = await getDiscoveryDeck(req.user, Array.isArray(blend) ? blend : []);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', requireAuth, async (req, res, next) => {
  try {
    const { productId, action } = req.body || {};
    if (!productId || !action) {
      return res.status(400).json({ error: 'productId and action are required.' });
    }
    const result = await recordDiscoveryFeedback(req.user.id, productId, action);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
