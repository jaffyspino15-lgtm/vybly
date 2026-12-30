import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Minus,
  Plus,
  ShoppingBag,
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

  const activeCart = user
    ? cart
    : previewCart || { items: [], budget, total: 0, remaining: budget, averageMatchScore: 0, palette: [] };
  const budgetPct = Math.min(100, Math.round(((activeCart.total || 0) / Math.max(1, budget)) * 100));

  const handleSmartRebuild = async () => {
    if (!requireAuthAction('Sign in to save your Smart Vibe Bag')) return;
    setBuilding(true);
    try {
      const { cart: nextCart } = await api.smartBuildCart({
        budget,
        blend: activeBlend,
      });
      setCart(nextCart);
      showToast(`Curated a ${nextCart.averageMatchScore}% match bag under ${formatPrice(budget)}`);
    } catch (err) {
      showToast(err.message || 'Could not rebuild bag', 'info');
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
    showToast('Cleared unlocked pieces', 'info');
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-vybly-border pb-6">
        <div>
          <p className="editorial-kicker">Your Selection</p>
          <h1 className="mt-2 font-display text-4xl font-normal text-vybly-ink sm:text-5xl">
            Shopping Bag
          </h1>
          <p className="mt-2 text-[13px] text-vybly-muted">
            Lock favorite pieces, set your budget ceiling, and let VYBLY balance the rest.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {user && activeCart.items?.length > 0 && (
            <button onClick={handleClearUnlocked} className="btn-secondary">
              Clear Unlocked
            </button>
          )}
          <button onClick={handleSmartRebuild} disabled={building} className="btn-primary">
            <Wand2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            {building ? 'Curating...' : 'Rebuild Smart Bag'}
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        {/* Items */}
        <div className="space-y-4 lg:col-span-8">
          {!user && (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-vybly-blush-deep bg-vybly-blush/60 px-5 py-4">
              <p className="text-[13px] text-vybly-charcoal">
                Previewing Smart Bag recommendations. Sign in to save pieces and check out.
              </p>
              <button
                onClick={() => requireAuthAction('Sign in to customize and save your bag')}
                className="btn-primary px-5 py-2 text-[12px]"
              >
                Sign in
              </button>
            </div>
          )}

          {activeCart.items?.length === 0 ? (
            <div className="border border-vybly-border bg-vybly-cream p-14 text-center">
              <ShoppingBag className="mx-auto h-8 w-8 text-vybly-subtle" strokeWidth={1.5} />
              <h3 className="mt-3 font-display text-2xl text-vybly-ink">Your bag is empty</h3>
              <p className="mt-1 text-[13px] text-vybly-muted">
                Let VYBLY assemble a cohesive edit under {formatPrice(budget)}, or browse pieces individually.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button onClick={handleSmartRebuild} className="btn-primary">
                  Auto-fill Edit
                </button>
                <Link to="/explore" className="btn-secondary">
                  Explore Collection
                </Link>
              </div>
            </div>
          ) : (
            activeCart.items.map((item) => (
              <div
                key={item.product_id}
                className={`flex flex-col gap-5 border bg-vybly-cream p-4 sm:flex-row sm:items-center ${
                  item.is_locked ? 'border-vybly-plum' : 'border-vybly-border'
                }`}
              >
                <Link
                  to={`/products/${item.product.slug}`}
                  className="aspect-[3/4] w-full shrink-0 overflow-hidden bg-vybly-blush/40 sm:w-24"
                >
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-vybly-subtle">
                      {item.slot_type || item.product.slot_type}
                    </span>
                    <span className="text-[11px] text-vybly-plum">
                      · {item.matchScore}% match
                    </span>
                    {item.is_locked && (
                      <span className="inline-flex items-center gap-1 bg-vybly-ink px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-vybly-ivory">
                        <Lock className="h-2.5 w-2.5" /> Locked
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/products/${item.product.slug}`}
                    className="mt-1 block truncate font-display text-xl font-normal text-vybly-ink hover:text-vybly-plum transition-colors"
                  >
                    {item.product.name}
                  </Link>
                  <p className="text-[12px] text-vybly-muted">
                    {item.reasons?.[0] || item.product.brand}
                  </p>
                </div>

                {user ? (
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="text-[15px] font-medium text-vybly-ink">
                      {formatPrice(item.lineTotal ?? item.product.price * item.quantity)}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateCartItem(item.product_id, { isLocked: !item.is_locked })}
                        className={`flex h-8 w-8 items-center justify-center border transition-colors ${
                          item.is_locked
                            ? 'border-vybly-ink bg-vybly-ink text-vybly-ivory'
                            : 'border-vybly-border bg-vybly-ivory text-vybly-muted hover:text-vybly-ink'
                        }`}
                        title={item.is_locked ? 'Unlock piece' : 'Lock piece during smart rebuild'}
                      >
                        {item.is_locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>

                      <div className="flex items-center border border-vybly-border bg-vybly-ivory">
                        <button
                          onClick={() =>
                            item.quantity > 1
                              ? updateCartItem(item.product_id, { quantity: item.quantity - 1 })
                              : removeCartItem(item.product_id)
                          }
                          className="p-1.5 text-vybly-muted hover:text-vybly-ink"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 text-[12px] text-vybly-ink">{item.quantity}</span>
                        <button
                          onClick={() =>
                            updateCartItem(item.product_id, { quantity: item.quantity + 1 })
                          }
                          className="p-1.5 text-vybly-muted hover:text-vybly-ink"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeCartItem(item.product_id)}
                        className="flex h-8 w-8 items-center justify-center text-vybly-subtle hover:text-rose-600 transition-colors"
                        title="Remove"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-[15px] font-medium text-vybly-ink">
                    {formatPrice(item.product.price)}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 border border-vybly-border bg-vybly-cream p-6 space-y-6">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="editorial-kicker">Target Budget</span>
                <span className="font-display text-2xl text-vybly-ink">{formatPrice(budget)}</span>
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
              <div className="mt-3 h-[3px] w-full bg-vybly-border">
                <div
                  className={`h-full transition-all duration-300 ${
                    activeCart.isOverBudget ? 'bg-rose-500' : 'bg-vybly-plum'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-[12px]">
                <span className="text-vybly-muted">Total: {formatPrice(activeCart.total)}</span>
                <span className={activeCart.isOverBudget ? 'text-rose-600' : 'text-vybly-plum'}>
                  {activeCart.isOverBudget
                    ? `${formatPrice(Math.abs(activeCart.remaining))} over`
                    : `${formatPrice(activeCart.remaining)} remaining`}
                </span>
              </div>
            </div>

            <div className="border-t border-vybly-border pt-5">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-vybly-muted">
                <span>Aesthetic Cohesion</span>
                <span className="text-vybly-ink">{activeCart.averageMatchScore || 0}% match</span>
              </div>
              <div className="mt-3 h-2 w-full" style={{ background: activeGradient }} />
              {activeCart.palette?.length > 0 && (
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-[11px] text-vybly-subtle">Palette:</span>
                  <div className="flex gap-1.5">
                    {activeCart.palette.map((hex) => (
                      <span
                        key={hex}
                        className="h-3.5 w-3.5 rounded-full border border-vybly-border"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {user && activeCart.items?.length > 0 && (
                <Link to="/checkout" className="btn-primary w-full py-3">
                  Proceed to Checkout ({formatPrice(activeCart.total)})
                </Link>
              )}
              <button
                onClick={handleSmartRebuild}
                disabled={building}
                className={`${user && activeCart.items?.length > 0 ? 'btn-secondary' : 'btn-primary'} w-full py-3`}
              >
                <Wand2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                {building ? 'Rebuilding...' : 'Optimize for My Mood'}
              </button>
            </div>
            <p className="text-center text-[11px] text-vybly-subtle">
              Complimentary delivery over {formatPrice(2999)}. Simulated checkout.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
