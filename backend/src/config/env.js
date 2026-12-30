import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();

const DEFAULT_FRONTEND_ORIGINS = [
  'https://frontend-wheat-eight-55.vercel.app',
  'http://localhost:5173',
];

function normalizeOrigin(value) {
  let cleaned = String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim()
    .replace(/\/+$/, '');
  if (!cleaned) return '';
  try {
    return new URL(cleaned).origin;
  } catch {
    return cleaned;
  }
}

// Read FRONTEND_URL (preferred) or CLIENT_ORIGIN (fallback) from environment.
// Supports comma-separated origins, accidental quotes, or trailing slashes.
const rawEnvOrigins = process.env.FRONTEND_URL || process.env.CLIENT_ORIGIN || '';
const envOrigins = rawEnvOrigins
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

// Combine configured env origins with the explicit production frontend origin
// (strict allowlist — never uses wildcard * or *.vercel.app).
const allowedOrigins = [
  ...new Set([...envOrigins, ...DEFAULT_FRONTEND_ORIGINS.map(normalizeOrigin)].filter(Boolean)),
];

export const config = {
  port: Number(process.env.PORT) || 4000,
  frontendUrl: allowedOrigins[0] || 'http://localhost:5173',
  clientOrigin: allowedOrigins[0] || 'http://localhost:5173',
  allowedOrigins,
  frontendUrlConfigured: Boolean(envOrigins.length > 0),
  demoAuthSecret: process.env.DEMO_AUTH_SECRET || 'vybly-local-demo-secret-v1-dev-only',
  supabaseUrl,
  supabaseServiceKey,
  supabaseAnonKey,
  storageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'moodboards',
  isSupabaseEnabled: Boolean(supabaseUrl && supabaseServiceKey),
  isVercel: Boolean(process.env.VERCEL),
};
