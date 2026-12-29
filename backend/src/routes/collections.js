import express from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  createCollection,
  deleteCollection,
  getCollectionByIdOrSlug,
  listCollections,
  toggleSavedCollection,
} from '../services/dataService.js';

const router = express.Router();

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const collections = await listCollections(req.user);
    res.json({ collections });
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrSlug', optionalAuth, async (req, res, next) => {
  try {
    const collection = await getCollectionByIdOrSlug(req.params.idOrSlug, req.user);
    if (!collection) {
      return res.status(404).json({ error: 'Collection not found.' });
    }
    res.json({ collection });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const collection = await createCollection(req.user.id, req.body || {});
    res.status(201).json({ collection });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const deleted = await deleteCollection(req.user.id, req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Collection not found or cannot be deleted.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/save', requireAuth, async (req, res, next) => {
  try {
    const result = await toggleSavedCollection(req.user.id, req.params.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
