import fs from 'fs';
import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { UPLOADS_DIR } from './services/dataService.js';
import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import collectionRoutes from './routes/collections.js';
import userRoutes from './routes/user.js';
import moodboardRoutes from './routes/moodboards.js';
import cartRoutes from './routes/cart.js';
import discoveryRoutes from './routes/discovery.js';
import outfitRoutes from './routes/outfit.js';
import orderRoutes from './routes/orders.js';

const app = express();

// Ensure local uploads directory exists for demo mode moodboard uploads
if (!config.isSupabaseEnabled) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || origin === config.clientOrigin || origin.includes('localhost')) {
        return cb(null, true);
      }
      cb(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '4mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'vybly-backend',
    mode: config.isSupabaseEnabled ? 'supabase' : 'local-demo',
    supabaseEnabled: config.isSupabaseEnabled,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api', userRoutes);
app.use('/api/moodboards', moodboardRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/discovery', discoveryRoutes);
app.use('/api/outfit', outfitRoutes);
app.use('/api/orders', orderRoutes);

// 404 handler for unknown API routes
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// Central error handler
app.use((err, _req, res, _next) => {
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 400 : 500);
  const message =
    err.code === 'LIMIT_FILE_SIZE'
      ? 'Image file must be under 5 MB.'
      : err.message || 'Something went wrong on the server.';
  if (status >= 500) {
    console.error('[VYBLY API Error]', err);
  }
  res.status(status).json({ error: message });
});

app.listen(config.port, () => {
  const modeLabel = config.isSupabaseEnabled ? 'Supabase Connected' : 'Local Demo Mode';
  console.log(`VYBLY backend running on http://localhost:${config.port} (${modeLabel})`);
});
