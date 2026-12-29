import express from 'express';
import { config } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { loginDemoUser, loginUser, signupUser, sanitizeUser } from '../services/authService.js';
import { updateUserProfile } from '../services/dataService.js';

const router = express.Router();

router.post('/signup', async (req, res, next) => {
  try {
    const result = await signupUser(req.body || {});
    res.status(201).json({ ...result, mode: config.isSupabaseEnabled ? 'supabase' : 'local-demo' });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const result = await loginUser(req.body || {});
    res.json({ ...result, mode: config.isSupabaseEnabled ? 'supabase' : 'local-demo' });
  } catch (err) {
    next(err);
  }
});

router.post('/demo', async (_req, res, next) => {
  try {
    const result = await loginDemoUser();
    res.json({ ...result, mode: 'local-demo' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: req.user,
    mode: config.isSupabaseEnabled ? 'supabase' : 'local-demo',
  });
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const updated = await updateUserProfile(req.user.id, req.body || {});
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
