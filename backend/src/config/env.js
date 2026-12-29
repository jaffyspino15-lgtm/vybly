import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();

export const config = {
  port: Number(process.env.PORT) || 4000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  demoAuthSecret: process.env.DEMO_AUTH_SECRET || 'vybly-local-demo-secret-v1-dev-only',
  supabaseUrl,
  supabaseServiceKey,
  supabaseAnonKey,
  storageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'moodboards',
  isSupabaseEnabled: Boolean(supabaseUrl && supabaseServiceKey),
};
