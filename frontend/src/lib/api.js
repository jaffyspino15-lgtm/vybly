function resolveApiBase(rawUrl) {
  const trimmed = String(rawUrl || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim()
    .replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (trimmed.endsWith('/api')) return trimmed;
  return `${trimmed}/api`;
}

const API_BASE = resolveApiBase(import.meta.env.VITE_API_URL);
const TOKEN_KEY = 'vybly_auth_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, isFormData = false } = options;
  const token = getStoredToken();
  const reqHeaders = { ...headers };

  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body !== undefined && !reqHeaders['Content-Type']) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: reqHeaders,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const error = new Error(
      'Unable to reach the server. Please check your connection or try again shortly.'
    );
    error.status = 0;
    throw error;
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message = (data && typeof data === 'object' && data.error) || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  health: () => apiRequest('/health'),
  catalogMeta: () => apiRequest('/catalog/meta'),
  listProducts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return;
      if (k === 'blend' && Array.isArray(v)) {
        if (v.length) qs.set('blend', JSON.stringify(v));
      } else if (k === 'palette' && Array.isArray(v)) {
        if (v.length) qs.set('palette', v.join(','));
      } else {
        qs.set(k, String(v));
      }
    });
    const query = qs.toString();
    return apiRequest(`/products${query ? `?${query}` : ''}`);
  },
  getProduct: (idOrSlug) => apiRequest(`/products/${encodeURIComponent(idOrSlug)}`),

  // Auth & Profile
  signup: (payload) => apiRequest('/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  loginDemo: () => apiRequest('/auth/demo', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
  updateProfile: (payload) => apiRequest('/auth/profile', { method: 'PATCH', body: payload }),

  // Favorites & Vibe Blends
  getFavorites: () => apiRequest('/favorites'),
  toggleFavorite: (productId) => apiRequest('/favorites/toggle', { method: 'POST', body: { productId } }),
  getVibeBlends: () => apiRequest('/vibe-blends'),
  createVibeBlend: (payload) => apiRequest('/vibe-blends', { method: 'POST', body: payload }),
  deleteVibeBlend: (id) => apiRequest(`/vibe-blends/${id}`, { method: 'DELETE' }),

  // Collections
  listCollections: () => apiRequest('/collections'),
  getCollection: (idOrSlug) => apiRequest(`/collections/${encodeURIComponent(idOrSlug)}`),
  createCollection: (payload) => apiRequest('/collections', { method: 'POST', body: payload }),
  deleteCollection: (id) => apiRequest(`/collections/${id}`, { method: 'DELETE' }),
  toggleSaveCollection: (id) => apiRequest(`/collections/${id}/save`, { method: 'POST' }),

  // Moodboards
  matchMoodboard: (payload) => apiRequest('/moodboards/match', { method: 'POST', body: payload }),
  getMoodboards: () => apiRequest('/moodboards'),
  createMoodboard: (payload) => apiRequest('/moodboards', { method: 'POST', body: payload }),
  updateMoodboard: (id, payload) => apiRequest(`/moodboards/${id}`, { method: 'PATCH', body: payload }),
  deleteMoodboard: (id) => apiRequest(`/moodboards/${id}`, { method: 'DELETE' }),
  uploadMoodboardImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return apiRequest('/moodboards/upload', { method: 'POST', body: fd, isFormData: true });
  },

  // Cart & Smart Vibe Cart
  getCart: () => apiRequest('/cart'),
  updateCartBudget: (budget) => apiRequest('/cart/budget', { method: 'PATCH', body: { budget } }),
  addToCart: (productId, quantity = 1, isLocked = false) =>
    apiRequest('/cart/items', { method: 'POST', body: { productId, quantity, isLocked } }),
  updateCartItem: (productId, updates) =>
    apiRequest(`/cart/items/${productId}`, { method: 'PATCH', body: updates }),
  removeCartItem: (productId) => apiRequest(`/cart/items/${productId}`, { method: 'DELETE' }),
  clearCart: (keepLocked = false) =>
    apiRequest(`/cart/clear?keepLocked=${keepLocked ? 'true' : 'false'}`, { method: 'DELETE' }),
  smartBuildCart: (payload) => apiRequest('/cart/smart-build', { method: 'POST', body: payload }),
  smartPreviewCart: (payload) => apiRequest('/cart/smart-preview', { method: 'POST', body: payload }),

  // Discovery Swipe Mode
  getDiscoveryDeck: (blend = []) => {
    const qs = blend?.length ? `?blend=${encodeURIComponent(JSON.stringify(blend))}` : '';
    return apiRequest(`/discovery/deck${qs}`);
  },
  sendDiscoveryFeedback: (productId, action) =>
    apiRequest('/discovery/feedback', { method: 'POST', body: { productId, action } }),

  // Whole Outfit Builder
  buildOutfit: (payload) => apiRequest('/outfit/build', { method: 'POST', body: payload }),
  getOutfitAlternatives: (slot, blend = [], currentId = '') => {
    const qs = new URLSearchParams();
    if (blend?.length) qs.set('blend', JSON.stringify(blend));
    if (currentId) qs.set('currentId', currentId);
    const query = qs.toString();
    return apiRequest(`/outfit/alternatives/${encodeURIComponent(slot)}${query ? `?${query}` : ''}`);
  },

  // Orders & Checkout
  previewOrderTotals: () => apiRequest('/orders/preview-totals'),
  checkout: (payload) => apiRequest('/orders/checkout', { method: 'POST', body: payload }),
  getOrders: () => apiRequest('/orders'),
  getOrder: (id) => apiRequest(`/orders/${encodeURIComponent(id)}`),
};
