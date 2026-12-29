import { createClient } from '@supabase/supabase-js';
import { config } from './env.js';

let adminClient = null;
let publicClient = null;

if (config.isSupabaseEnabled) {
  // Backend-only client with service-role key. Never expose this to the frontend.
  adminClient = createClient(config.supabaseUrl, config.supabaseServiceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  if (config.supabaseAnonKey) {
    publicClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
}

export const supabaseAdmin = adminClient;
export const supabasePublic = publicClient;
