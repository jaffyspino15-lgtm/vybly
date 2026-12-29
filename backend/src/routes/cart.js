import express from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  buildAndSaveSmartCart,
  clearCart,
  getUserCart,
  previewSmartCart,
  removeCartItem,
  updateCartBudget,
  updateCartItem,
  upsertCartItem,
} from '../services/dataService.js';

const router = express.Router();

// Public preview so visitors can experience Smart Vibe Cart before signing in
router.post('/smart-preview', optionalAuth, async (req, res, next) => {
  try {
    const preview = await previewSmartCart(req.body || {}, req.user);
    res.json({ cart: preview });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const cart = await getUserCart(req.user);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

router.patch('/budget', requireAuth, async (req, res, next) => {
  try {
    const cart = await updateCartBudget(req.user, req.body?.budget);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

router.post('/items', requireAuth, async (req, res, next) => {
  try {
    const cart = await upsertCartItem(req.user, req.body || {});
    res.status(201).json({ cart });
  } catch (err) {
    next(err);
  }
});

router.patch('/items/:productId', requireAuth, async (req, res, next) => {
  try {
    const cart = await updateCartItem(req.user, req.params.productId, req.body || {});
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:productId', requireAuth, async (req, res, next) => {
  try {
    const cart = await removeCartItem(req.user, req.params.productId);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

router.delete('/clear', requireAuth, async (req, res, next) => {
  try {
    const keepLocked = req.query.keepLocked === 'true';
    const cart = await clearCart(req.user, keepLocked);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

router.post('/smart-build', requireAuth, async (req, res, next) => {
  try {
    const cart = await buildAndSaveSmartCart(req.user, req.body || {});
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

export default router;
