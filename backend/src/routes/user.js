import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  createVibeBlend,
  deleteVibeBlend,
  listFavorites,
  listVibeBlends,
  toggleFavorite,
} from '../services/dataService.js';

const router = express.Router();

router.get('/favorites', requireAuth, async (req, res, next) => {
  try {
    const favorites = await listFavorites(req.user.id);
    res.json({ favorites });
  } catch (err) {
    next(err);
  }
});

router.post('/favorites/toggle', requireAuth, async (req, res, next) => {
  try {
    const productId = req.body?.productId;
    if (!productId) return res.status(400).json({ error: 'productId is required.' });
    const result = await toggleFavorite(req.user.id, productId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/vibe-blends', requireAuth, async (req, res, next) => {
  try {
    const blends = await listVibeBlends(req.user.id);
    res.json({ blends });
  } catch (err) {
    next(err);
  }
});

router.post('/vibe-blends', requireAuth, async (req, res, next) => {
  try {
    const blend = await createVibeBlend(req.user.id, req.body || {});
    res.status(201).json({ blend });
  } catch (err) {
    next(err);
  }
});

router.delete('/vibe-blends/:id', requireAuth, async (req, res, next) => {
  try {
    const deleted = await deleteVibeBlend(req.user.id, req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Vibe blend not found.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
