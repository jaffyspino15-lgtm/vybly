import express from 'express';
import multer from 'multer';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  createMoodboard,
  deleteMoodboard,
  listMoodboards,
  listProducts,
  updateMoodboard,
  uploadMoodboardImage,
} from '../services/dataService.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.mimetype)) {
      const err = new Error('Please upload a JPG, PNG, WebP, or GIF image.');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

router.post('/match', optionalAuth, async (req, res, next) => {
  try {
    const palette = Array.isArray(req.body?.palette) ? req.body.palette : [];
    const blend = Array.isArray(req.body?.blend) ? req.body.blend : [];
    const result = await listProducts({ palette, blend, sort: 'match' }, req.user);
    res.json({
      products: result.products.slice(0, 12),
      palette,
      blendSummary: result.blendSummary,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const moodboards = await listMoodboards(req.user.id);
    res.json({ moodboards });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const moodboard = await createMoodboard(req.user.id, req.body || {});
    res.status(201).json({ moodboard });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const moodboard = await updateMoodboard(req.user.id, req.params.id, req.body || {});
    if (!moodboard) return res.status(404).json({ error: 'Moodboard not found.' });
    res.json({ moodboard });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const deleted = await deleteMoodboard(req.user.id, req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Moodboard not found.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/upload', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please select an image file.' });
    const uploaded = await uploadMoodboardImage(req.user.id, req.file);
    res.status(201).json(uploaded);
  } catch (err) {
    next(err);
  }
});

export default router;
