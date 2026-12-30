import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../lib/api.js';
import { blendGradient, normalizeBlendClient } from '../lib/color.js';

const AppContext = createContext(null);

const LOCAL_BLEND_KEY = 'vybly_active_blend';

function loadInitialBlend() {
  try {
    const raw = localStorage.getItem(LOCAL_BLEND_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch {
    // ignore
  }
  return [
    { slug: 'soft-girl', percentage: 45 },
    { slug: 'minimalist', percentage: 35 },
    { slug: 'vintage', percentage: 20 },
  ];
}

export function AppProvider({ children }) {
  const [mode, setMode] = useState('connecting');
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [aesthetics, setAesthetics] = useState([]);

  const [user, setUser] = useState(null);
  const [cart, setCart] = useState({ items: [], budget: 12000, total: 0, remaining: 12000, itemCount: 0, averageMatchScore: 0, palette: [] });
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [activeBlend, setActiveBlendState] = useState(loadInitialBlend);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 2800);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!getStoredToken()) {
      setCart({ items: [], budget: 12000, total: 0, remaining: 12000, itemCount: 0, averageMatchScore: 0, palette: [] });
      return null;
    }
    try {
      const { cart: nextCart } = await api.getCart();
      setCart(nextCart);
      return nextCart;
    } catch {
      return null;
    }
  }, []);

  const refreshFavorites = useCallback(async () => {
    if (!getStoredToken()) {
      setFavoriteIds(new Set());
      return;
    }
    try {
      const { favorites } = await api.getFavorites();
      setFavoriteIds(new Set((favorites || []).map((f) => f.id)));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const [health, meta] = await Promise.all([api.health(), api.catalogMeta()]);
        if (!mounted) return;
        setMode(health.mode || 'local-demo');
        setCategories(meta.categories || []);
        setAesthetics(meta.aesthetics || []);

        if (getStoredToken()) {
          try {
            const { user: me } = await api.me();
            if (!mounted) return;
            setUser(me);
            if (me?.active_blend?.length) {
              setActiveBlendState(me.active_blend);
            }
            const [{ cart: userCart }, { favorites }] = await Promise.all([
              api.getCart(),
              api.getFavorites(),
            ]);
            if (!mounted) return;
            setCart(userCart);
            setFavoriteIds(new Set((favorites || []).map((f) => f.id)));
          } catch {
            setStoredToken('');
            setUser(null);
          }
        }
      } catch (err) {
        console.error('VYBLY bootstrap failed:', err);
        if (mounted) setMode('offline');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const setActiveBlend = useCallback(
    async (nextBlend, persistRemote = true) => {
      const normalized = normalizeBlendClient(nextBlend);
      setActiveBlendState(normalized);
      try {
        localStorage.setItem(LOCAL_BLEND_KEY, JSON.stringify(normalized));
      } catch {
        // ignore
      }
      if (persistRemote && getStoredToken()) {
        try {
          const { user: updated } = await api.updateProfile({ active_blend: normalized });
          setUser(updated);
        } catch {
          // ignore silent remote sync failure
        }
      }
    },
    []
  );

  const handleAuthSuccess = useCallback(
    async (result) => {
      if (result.token) setStoredToken(result.token);
      setUser(result.user);
      if (result.user?.active_blend?.length) {
        setActiveBlendState(result.user.active_blend);
      }
      setAuthModalOpen(false);
      await Promise.all([refreshCart(), refreshFavorites()]);
      showToast(`Welcome, ${result.user?.display_name || 'Guest'}`);
    },
    [refreshCart, refreshFavorites, showToast]
  );

  const login = useCallback(
    async (email, password) => {
      const res = await api.login({ email, password });
      await handleAuthSuccess(res);
      return res;
    },
    [handleAuthSuccess]
  );

  const signup = useCallback(
    async (email, password, displayName) => {
      const res = await api.signup({ email, password, displayName });
      await handleAuthSuccess(res);
      return res;
    },
    [handleAuthSuccess]
  );

  const loginDemo = useCallback(async () => {
    const res = await api.loginDemo();
    await handleAuthSuccess(res);
    return res;
  }, [handleAuthSuccess]);

  const logout = useCallback(() => {
    setStoredToken('');
    setUser(null);
    setFavoriteIds(new Set());
    setCart({ items: [], budget: 12000, total: 0, remaining: 12000, itemCount: 0, averageMatchScore: 0, palette: [] });
    showToast('Signed out', 'info');
  }, [showToast]);

  const requireAuthAction = useCallback(
    (msg = 'Sign in to save your preferences') => {
      if (user) return true;
      showToast(msg, 'info');
      setAuthModalOpen(true);
      return false;
    },
    [user, showToast]
  );

  const toggleFavorite = useCallback(
    async (productId) => {
      if (!requireAuthAction('Sign in to save favorites')) return false;
      const { isFavorite } = await api.toggleFavorite(productId);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (isFavorite) next.add(productId);
        else next.delete(productId);
        return next;
      });
      showToast(isFavorite ? 'Saved to favorites' : 'Removed from favorites');
      return isFavorite;
    },
    [requireAuthAction, showToast]
  );

  const addToCart = useCallback(
    async (productId, quantity = 1, isLocked = false, silent = false) => {
      if (!requireAuthAction('Sign in to add pieces to your bag')) return null;
      const { cart: nextCart } = await api.addToCart(productId, quantity, isLocked);
      setCart(nextCart);
      if (!silent) showToast('Added to bag');
      return nextCart;
    },
    [requireAuthAction, showToast]
  );

  const addMultipleToCart = useCallback(
    async (entries = [], label = 'pieces') => {
      if (!entries.length) return null;
      if (!requireAuthAction('Sign in to add pieces to your bag')) return null;
      let latestCart = null;
      for (const entry of entries) {
        const id = typeof entry === 'string' ? entry : entry.productId;
        const locked = typeof entry === 'object' ? Boolean(entry.isLocked) : false;
        const { cart: nextCart } = await api.addToCart(id, 1, locked);
        latestCart = nextCart;
      }
      if (latestCart) setCart(latestCart);
      showToast(`Added ${entries.length} ${label} to bag`);
      return latestCart;
    },
    [requireAuthAction, showToast]
  );

  const updateCartItem = useCallback(async (productId, updates) => {
    const { cart: nextCart } = await api.updateCartItem(productId, updates);
    setCart(nextCart);
    return nextCart;
  }, []);

  const removeCartItem = useCallback(
    async (productId) => {
      const { cart: nextCart } = await api.removeCartItem(productId);
      setCart(nextCart);
      showToast('Removed from bag', 'info');
      return nextCart;
    },
    [showToast]
  );

  const updateCartBudget = useCallback(async (budget) => {
    const { cart: nextCart } = await api.updateCartBudget(budget);
    setCart(nextCart);
    return nextCart;
  }, []);

  const activeGradient = useMemo(
    () => blendGradient(activeBlend, aesthetics),
    [activeBlend, aesthetics]
  );

  const value = {
    mode,
    loading,
    categories,
    aesthetics,
    user,
    setUser,
    cart,
    setCart,
    favoriteIds,
    activeBlend,
    activeGradient,
    setActiveBlend,
    authModalOpen,
    setAuthModalOpen,
    toast,
    showToast,
    login,
    signup,
    loginDemo,
    logout,
    requireAuthAction,
    refreshCart,
    refreshFavorites,
    toggleFavorite,
    addToCart,
    addMultipleToCart,
    updateCartItem,
    removeCartItem,
    updateCartBudget,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
