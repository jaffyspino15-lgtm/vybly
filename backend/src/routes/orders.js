import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  computeOrderTotals,
  createOrderFromCart,
  getOrderById,
  getUserCart,
  listOrders,
} from '../services/dataService.js';

const router = express.Router();

router.get('/preview-totals', requireAuth, async (req, res, next) => {
  try {
    const cart = await getUserCart(req.user);
    res.json({
      totals: computeOrderTotals(cart.total),
      freeShippingThreshold: 2999,
      currency: 'INR',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const orders = await listOrders(req.user.id);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const order = await getOrderById(req.user.id, req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.post('/checkout', requireAuth, async (req, res, next) => {
  try {
    const order = await createOrderFromCart(req.user, req.body || {});
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
