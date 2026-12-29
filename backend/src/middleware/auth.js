import { getUserFromToken } from '../services/authService.js';

export function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (token) {
      req.user = await getUserFromToken(token);
      req.token = token;
    } else {
      req.user = null;
      req.token = null;
    }
    next();
  } catch {
    req.user = null;
    req.token = null;
    next();
  }
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Please sign in to continue.' });
    }
    const user = await getUserFromToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }
    req.user = user;
    req.token = token;
    next();
  } catch {
    return res.status(401).json({ error: 'Authentication failed.' });
  }
}
