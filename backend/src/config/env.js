import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');

// Prefer FRONTEND_URL; fall back to CLIENT_ORIGIN for backward compatibility.
// Supports comma-separated origins (e.g. "https://app.example.com,http://localhost:5173").
const rawFrontendOrigins =
  process.env.FRONTEND_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const allowedOrigins = [
  ...new Set(
    rawFrontendOrigins
      .split(',')
      .map(normalizeOrigin)
      .filter(Boolean)
  ),
];

export const config = {
  port: Number(process.env.PORT) || 4000,
  frontendUrl: allowedOrigins[0] || 'http://localhost:5173',
  clientOrigin: allowedOrigins[0] || 'http://localhost:5173',
  allowedOrigins,
  demoAuthSecret: process.env.DEMO_AUTH_SECRET || 'vybly-local-demo-secret-v1-dev-only',
  supabaseUrl,
  supabaseServiceKey,
  supabaseAnonKey,
  storageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'moodboards',
  isSupabaseEnabled: Boolean(supabaseUrl && supabaseServiceKey),
  isVercel: Boolean(process.env.VERCEL),
};
