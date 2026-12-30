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

// Ensure local uploads directory exists for non-serverless local demo mode
if (!config.isSupabaseEnabled && !config.isVercel) {
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch {
    // Ignore on read-only filesystems
  }
}

// Strict CORS configuration applied before all routes & preflight requests
const LOCAL_DEV_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function isOriginAllowed(origin) {
  if (!origin) return true; // Non-browser tools (curl, health checks, server-to-server)
  const normalized = origin.replace(/\/+$/, '');
  if (config.allowedOrigins.includes(normalized)) return true;
  if (LOCAL_DEV_ORIGIN_RE.test(normalized)) return true;
  return false;
}

const corsOptions = {
  origin: (origin, cb) => {
    if (isOriginAllowed(origin)) return cb(null, true);
    console.warn('[VYBLY CORS] Blocked origin:', origin, '| allowed:', config.allowedOrigins);
    return cb(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json({ limit: '4mb' }));

if (!config.isVercel) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}

// Root health check (prevents "Cannot GET /" in production)
app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'vybly-backend',
    status: 'running',
    mode: config.isSupabaseEnabled ? 'supabase' : 'local-demo',
    supabaseEnabled: config.isSupabaseEnabled,
    corsConfiguredFromEnv: config.frontendUrlConfigured,
    allowedOrigins: config.allowedOrigins,
    health: '/api/health',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'vybly-backend',
    mode: config.isSupabaseEnabled ? 'supabase' : 'local-demo',
    supabaseEnabled: config.isSupabaseEnabled,
    corsConfiguredFromEnv: config.frontendUrlConfigured,
    allowedOrigins: config.allowedOrigins,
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

// Only bind a port when running outside Vercel's serverless runtime
if (!config.isVercel) {
  app.listen(config.port, () => {
    const modeLabel = config.isSupabaseEnabled ? 'Supabase Connected' : 'Local Demo Mode';
    console.log(`VYBLY backend running on http://localhost:${config.port} (${modeLabel})`);
  });
}

export default app;
