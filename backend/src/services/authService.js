import crypto from 'crypto';
import { config } from '../config/env.js';
import { supabaseAdmin, supabasePublic } from '../config/supabase.js';
import { localStore, hashPassword, verifyPassword } from '../store/localStore.js';
import { makeId } from '../utils/helpers.js';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signDemoToken(userId, email) {
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: userId,
      email,
      iat: Date.now(),
      exp: Date.now() + TOKEN_TTL_MS,
    })
  );
  const sig = crypto
    .createHmac('sha256', config.demoAuthSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyDemoToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', config.demoAuthSecret)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const data = JSON.parse(base64UrlDecode(payload));
    if (!data?.sub || Date.now() > Number(data.exp || 0)) return null;
    return data;
  } catch {
    return null;
  }
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    display_name: user.display_name || user.email?.split('@')[0] || 'Viber',
    avatar_url: user.avatar_url || '',
    bio: user.bio || '',
    preferred_budget: Number(user.preferred_budget ?? 12000),
    preferred_categories: Array.isArray(user.preferred_categories) ? user.preferred_categories : [],
    active_blend: Array.isArray(user.active_blend) ? user.active_blend : [],
    created_at: user.created_at,
  };
}

export async function getUserFromToken(token) {
  if (!token) return null;

  if (config.isSupabaseEnabled) {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) return null;

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    return sanitizeUser({
      id: data.user.id,
      email: data.user.email,
      display_name:
        profile?.display_name ||
        data.user.user_metadata?.display_name ||
        data.user.email?.split('@')[0],
      avatar_url: profile?.avatar_url || '',
      bio: profile?.bio || '',
      preferred_budget: profile?.preferred_budget ?? 12000,
      preferred_categories: profile?.preferred_categories || [],
      active_blend: profile?.active_blend || [],
      created_at: profile?.created_at || data.user.created_at,
    });
  }

  const decoded = verifyDemoToken(token);
  if (!decoded) return null;
  const user = localStore.state.users.find((u) => u.id === decoded.sub);
  return sanitizeUser(user);
}

export async function signupUser({ email, password, displayName }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  const cleanName = String(displayName || '').trim() || cleanEmail.split('@')[0] || 'Viber';

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    const err = new Error('Please enter a valid email address.');
    err.status = 400;
    throw err;
  }
  if (cleanPassword.length < 6) {
    const err = new Error('Password must be at least 6 characters.');
    err.status = 400;
    throw err;
  }

  if (config.isSupabaseEnabled) {
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password: cleanPassword,
      email_confirm: true,
      user_metadata: { display_name: cleanName },
    });
    if (error) {
      const err = new Error(error.message || 'Unable to create account.');
      err.status = 400;
      throw err;
    }

    let token = null;
    if (supabasePublic) {
      const { data: sessionData, error: signInError } = await supabasePublic.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });
      if (signInError || !sessionData?.session?.access_token) {
        const err = new Error(
          'Account created, but automatic sign-in failed. Please switch to Sign in and try again.'
        );
        err.status = 500;
        throw err;
      }
      token = sessionData.session.access_token;
    } else {
      const err = new Error('SUPABASE_ANON_KEY is missing on the server for signing in.');
      err.status = 500;
      throw err;
    }

    const user = await getUserFromToken(token) || sanitizeUser({
      id: created.user.id,
      email: cleanEmail,
      display_name: cleanName,
      preferred_budget: 12000,
    });
    return { user, token };
  }

  const existing = localStore.state.users.find((u) => u.email === cleanEmail);
  if (existing) {
    const err = new Error('An account with that email already exists.');
    err.status = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const newUser = {
    id: makeId('usr'),
    email: cleanEmail,
    password_hash: hashPassword(cleanPassword),
    display_name: cleanName,
    avatar_url: '',
    bio: '',
    preferred_budget: 12000,
    preferred_categories: [],
    active_blend: [],
    created_at: now,
    updated_at: now,
  };
  localStore.state.users.push(newUser);
  localStore.state.carts.push({
    id: makeId('cart'),
    user_id: newUser.id,
    budget: 12000,
    created_at: now,
    updated_at: now,
  });
  localStore.save();

  const token = signDemoToken(newUser.id, newUser.email);
  return { user: sanitizeUser(newUser), token };
}

export async function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanPassword) {
    const err = new Error('Email and password are required.');
    err.status = 400;
    throw err;
  }

  if (config.isSupabaseEnabled) {
    if (!supabasePublic) {
      const err = new Error('SUPABASE_ANON_KEY is required on the backend for password sign-in.');
      err.status = 500;
      throw err;
    }
    const { data, error } = await supabasePublic.auth.signInWithPassword({
      email: cleanEmail,
      password: cleanPassword,
    });
    if (error || !data?.session?.access_token) {
      const err = new Error('Invalid email or password.');
      err.status = 401;
      throw err;
    }
    const user = await getUserFromToken(data.session.access_token);
    return { user, token: data.session.access_token };
  }

  const user = localStore.state.users.find((u) => u.email === cleanEmail);
  if (!user || !verifyPassword(cleanPassword, user.password_hash)) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }
  const token = signDemoToken(user.id, user.email);
  return { user: sanitizeUser(user), token };
}

export async function loginDemoUser() {
  if (config.isSupabaseEnabled) {
    const err = new Error('One-click demo sign-in is only available in Local Demo Mode.');
    err.status = 400;
    throw err;
  }
  const demo = localStore.state.users.find((u) => u.email === 'demo@vybly.app');
  if (!demo) {
    const err = new Error('Demo account is not initialized.');
    err.status = 500;
    throw err;
  }
  const token = signDemoToken(demo.id, demo.email);
  return { user: sanitizeUser(demo), token };
}
