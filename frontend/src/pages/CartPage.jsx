import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  Unlock,
  Wand2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';

export default function CartPage() {
  const {
    user,
    cart,
    setCart,
    activeBlend,
    activeGradient,
    requireAuthAction,
    updateCartBudget,
    updateCartItem,
    removeCartItem,
    showToast,
  } = useApp();

  const [budget, setBudget] = useState(cart.budget || 12000);
  const [building, setBuilding] = useState(false);
  const [previewCart, setPreviewCart] = useState(null);

  useEffect(() => {
    if (user) {
      setBudget(cart.budget || user.preferred_budget || 12000);
    }
  }, [user, cart.budget]);

  useEffect(() => {
    if (!user) {
      api
        .smartPreviewCart({ budget, blend: activeBlend })
        .then((res) => setPreviewCart(res.cart))
        .catch(() => {});
    }
  }, [user, budget, activeBlend]);

  const activeCart = user ? cart : previewCart || { items: [], budget, total: 0, remaining: budget, averageMatchScore: 0, palette: [] };
  const budgetPct = Math.min(100, Math.round(((activeCart.total || 0) / Math.max(1, budget)) * 100));

  const handleSmartRebuild = async () => {
    if (!requireAuthAction('Sign in to save your Smart Vibe Cart')) return;
    setBuilding(true);
    try {
      const { cart: nextCart } = await api.smartBuildCart({
        budget,
        blend: activeBlend,
      });
      setCart(nextCart);
      showToast(`Built a ${nextCart.averageMatchScore}% match cart under ${formatPrice(budget)}`);
    } catch (err) {
      showToast(err.message || 'Smart build failed', 'info');
    } finally {
      setBuilding(false);
    }
  };

  const handleBudgetCommit = async (nextBudget) => {
    setBudget(nextBudget);
    if (user) {
      await updateCartBudget(nextBudget);
    }
  };

  const handleClearUnlocked = async () => {
    if (!user) return;
    const { cart: nextCart } = await api.clearCart(true);
    setCart(nextCart);
    showToast('Cleared unlocked items', 'info');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip-soft">
            <SlidersHorizontal className="h-3.5 w-3.5 text-violet-600" />
            Auto-Curated Under Budget
          </span>
          <h1 className="mt-2 text-3xl font-bold text-vybly-ink sm:text-4xl">Smart Vibe Cart</h1>
          <p className="mt-1 text-sm text-vybly-muted">
            Lock the pieces you love, slide your budget, and let VYBLY fill the rest with matching harmony.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {user && activeCart.items?.length > 0 && (
            <button onClick={handleClearUnlocked} className="btn-secondary !py-2">
              Clear Unlocked
            </button>
          )}
          <button onClick={handleSmartRebuild} disabled={building} className="btn-primary">
            <Wand2 className="h-4 w-4" />
            {building ? 'Curating...' : 'Rebuild Smart Cart'}
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="space-y-4 lg:col-span-8">
          {!user && (
            <div className="rounded-3xl border border-[#e6d9e7] bg-[#f7f1f7] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-semibold text-vybly-ink">
                Previewing Smart Vibe Cart live — sign in to lock items &amp; save your cart.
              </div>
              <button
                onClick={() => requireAuthAction('Sign in to customize and save your cart')}
                className="btn-primary !py-2 !px-4 !text-xs"
              >
                Sign in
              </button>
            </div>
          )}

          {activeCart.items?.length === 0 ? (
            <div className="rounded-4xl glass-panel p-12 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-violet-400" />
              <h3 className="mt-3 text-xl font-bold text-vybly-ink">Your cart is ready for a vibe</h3>
              <p className="mt-1 text-sm text-vybly-muted">
                Click &quot;Rebuild Smart Cart&quot; to auto-fill a cohesive set under {formatPrice(budget)}.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button onClick={handleSmartRebuild} className="btn-primary">
                  <Wand2 className="h-4 w-4" /> Auto-fill Setup
                </button>
                <Link to="/explore" className="btn-secondary">
                  Browse Catalog
                </Link>
              </div>
            </div>
          ) : (
            activeCart.items.map((item) => (
              <div
                key={item.product_id}
                className={`glass-card flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center ${
                  item.is_locked ? 'ring-2 ring-violet-300/80' : ''
                }`}
              >
                <Link
                  to={`/products/${item.product.slug}`}
                  className="h-24 w-full shrink-0 overflow-hidden rounded-2xl bg-violet-50 sm:w-28"
                >
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-700">
                      {item.slot_type || item.product.slot_type}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700">
                      {item.matchScore}% vibe match
                    </span>
                    {item.is_locked && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-vybly-ink px-2 py-0.5 text-[10px] font-bold text-white">
                        <Lock className="h-2.5 w-2.5" /> Locked
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/products/${item.product.slug}`}
                    className="mt-1 block truncate text-base font-bold text-vybly-ink hover:text-violet-700"
                  >
                    {item.product.name}
                  </Link>
                  <p className="text-xs text-vybly-muted">{item.reasons?.[0] || item.product.brand}</p>
                </div>

                {user ? (
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <div className="text-lg font-extrabold text-vybly-ink">
                      {formatPrice(item.lineTotal ?? item.product.price * item.quantity)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateCartItem(item.product_id, { isLocked: !item.is_locked })}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                          item.is_locked
                            ? 'border-vybly-ink bg-vybly-ink text-white'
                            : 'border-violet-200 bg-white text-vybly-muted hover:text-vybly-ink'
                        }`}
                        title={item.is_locked ? 'Unlock item' : 'Lock item during smart rebuild'}
                      >
                        {item.is_locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>

                      <div className="flex items-center rounded-full border border-violet-200 bg-white/80">
                        <button
                          onClick={() =>
                            item.quantity > 1
                              ? updateCartItem(item.product_id, { quantity: item.quantity - 1 })
                              : removeCartItem(item.product_id)
                          }
                          className="p-1.5 text-vybly-muted hover:text-vybly-ink"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-2 text-xs font-bold text-vybly-ink">{item.quantity}</span>
                        <button
                          onClick={() =>
                            updateCartItem(item.product_id, { quantity: item.quantity + 1 })
                          }
                          className="p-1.5 text-vybly-muted hover:text-vybly-ink"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeCartItem(item.product_id)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-vybly-muted hover:bg-rose-50 hover:text-rose-500"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-lg font-extrabold text-vybly-ink">
                    {formatPrice(item.product.price)}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Budget & Harmony Sidebar */}
        <div className="space-y-5 lg:col-span-4">
          <div className="sticky top-24 rounded-4xl glass-panel p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-vybly-ink">Target Budget</span>
                <span className="text-2xl font-extrabold text-vybly-ink">{formatPrice(budget)}</span>
              </div>
              <input
                type="range"
                min={2000}
                max={30000}
                step={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                onMouseUp={(e) => handleBudgetCommit(Number(e.target.value))}
                onTouchEnd={(e) => handleBudgetCommit(Number(e.target.value))}
                className="vibe-slider mt-3 w-full"
              />
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-violet-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    activeCart.isOverBudget
                      ? 'bg-[#c96e7d]'
                      : 'bg-[#7d6a91]'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs font-semibold">
                <span className="text-vybly-muted">Spent: {formatPrice(activeCart.total)}</span>
                <span className={activeCart.isOverBudget ? 'text-rose-600' : 'text-emerald-700'}>
                  {activeCart.isOverBudget
                    ? `${formatPrice(Math.abs(activeCart.remaining))} over`
                    : `${formatPrice(activeCart.remaining)} left`}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/75 p-4 border border-white">
              <div className="flex items-center justify-between text-xs font-bold text-vybly-muted">
                <span>Setup Harmony</span>
                <span className="text-violet-700">{activeCart.averageMatchScore || 0}% avg match</span>
              </div>
              <div
                className="mt-2.5 h-3 w-full rounded-full"
                style={{ background: activeGradient }}
              />
              <div className="mt-3 flex items-center gap-2">
                <span className="text-[11px] font-semibold text-vybly-muted">Palette:</span>
                <div className="flex gap-1.5">
                  {(activeCart.palette || []).map((hex) => (
                    <span
                      key={hex}
                      className="h-5 w-5 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {user && activeCart.items?.length > 0 && (
              <Link to="/checkout" className="btn-primary w-full py-3">
                <ShoppingBag className="h-4 w-4" />
                Proceed to Checkout ({formatPrice(activeCart.total)})
              </Link>
            )}
            <button onClick={handleSmartRebuild} disabled={building} className={`${user && activeCart.items?.length > 0 ? 'btn-secondary' : 'btn-primary'} w-full py-3`}>
              <Wand2 className="h-4 w-4" />
              {building ? 'Rebuilding...' : 'Optimize for My Vibe'}
            </button>
            <p className="text-center text-[11px] text-[#6f627d]">
              Free delivery above {formatPrice(2999)} across India · Demo payments only.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
