import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, RefreshCw, ShoppingBag, Shuffle, Unlock, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';

const SLOT_LABELS = {
  dress: 'Dress',
  top: 'Top',
  bottom: 'Bottom',
  outerwear: 'Outerwear',
  shoes: 'Shoes',
  bag: 'Bag',
  jewelry: 'Jewelry',
  accessory: 'Eyewear',
};

export default function OutfitBuilderPage() {
  const {
    aesthetics,
    activeBlend,
    activeGradient,
    setActiveBlend,
    addToCart,
    requireAuthAction,
    showToast,
  } = useApp();

  const [mode, setMode] = useState('dress');
  const [includeOuterwear, setIncludeOuterwear] = useState(false);
  const [budget, setBudget] = useState(14000);
  const [lockedSlots, setLockedSlots] = useState({});
  const [excludeIds, setExcludeIds] = useState([]);
  const [outfit, setOutfit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingAll, setAddingAll] = useState(false);

  const [swapSlot, setSwapSlot] = useState(null);
  const [alternatives, setAlternatives] = useState([]);
  const [loadingAlts, setLoadingAlts] = useState(false);

  const fetchOutfit = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      try {
        const res = await api.buildOutfit({
          mode: overrides.mode ?? mode,
          budget: overrides.budget ?? budget,
          blend: overrides.blend ?? activeBlend,
          lockedSlots: overrides.lockedSlots ?? lockedSlots,
          excludeIds: overrides.excludeIds ?? excludeIds,
          includeOuterwear: overrides.includeOuterwear ?? includeOuterwear,
        });
        setOutfit(res.outfit);
      } catch {
        showToast('Could not assemble outfit', 'info');
      } finally {
        setLoading(false);
      }
    },
    [mode, budget, activeBlend, lockedSlots, excludeIds, includeOuterwear, showToast]
  );

  useEffect(() => {
    fetchOutfit();
  }, [mode, includeOuterwear, activeBlend]);

  const handleModeSwitch = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setLockedSlots((prev) => {
      const copy = { ...prev };
      if (nextMode === 'dress') {
        delete copy.top;
        delete copy.bottom;
      } else {
        delete copy.dress;
      }
      return copy;
    });
    setExcludeIds([]);
  };

  const toggleLock = (slot, productId) => {
    setLockedSlots((prev) => {
      const next = { ...prev };
      if (next[slot]) delete next[slot];
      else next[slot] = productId;
      return next;
    });
  };

  const handleShuffle = () => {
    const unlockedIds = (outfit?.slots || [])
      .filter((s) => !lockedSlots[s.slot])
      .map((s) => s.product.id);
    const nextExclude = [...new Set([...excludeIds, ...unlockedIds])].slice(-24);
    setExcludeIds(nextExclude);
    fetchOutfit({ excludeIds: nextExclude });
  };

  const handleOpenSwap = async (slot, currentId) => {
    setSwapSlot({ slot, currentId });
    setLoadingAlts(true);
    try {
      const res = await api.getOutfitAlternatives(slot, activeBlend, currentId);
      setAlternatives(res.alternatives || []);
    } catch {
      setAlternatives([]);
    } finally {
      setLoadingAlts(false);
    }
  };

  const handlePickAlternative = (slot, product) => {
    const nextLocked = { ...lockedSlots, [slot]: product.id };
    setLockedSlots(nextLocked);
    setSwapSlot(null);
    fetchOutfit({ lockedSlots: nextLocked });
    showToast(`Selected ${product.name}`);
  };

  const handleQuickMood = async (slug) => {
    const nextBlend = [{ slug, percentage: 100 }];
    setLockedSlots({});
    setExcludeIds([]);
    await setActiveBlend(nextBlend);
    showToast(`Styled for ${slug.replace('-', ' ')}`);
  };

  const handleAddFullOutfit = async () => {
    if (!outfit?.slots?.length) return;
    if (!requireAuthAction('Sign in to add the complete look to your bag')) return;
    setAddingAll(true);
    try {
      for (const item of outfit.slots) {
        await addToCart(item.product.id, 1, Boolean(lockedSlots[item.slot]));
      }
      showToast(`Added ${outfit.slots.length}-piece outfit to bag`);
    } finally {
      setAddingAll(false);
    }
  };

  const items = outfit?.slots || [];
  const total = outfit?.total || 0;
  const remaining = outfit?.remaining ?? budget;
  const pct = Math.min(100, Math.round((total / Math.max(1, budget)) * 100));

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-vybly-border pb-6">
        <div>
          <p className="editorial-kicker">Complete Styling</p>
          <h1 className="mt-2 font-display text-4xl font-normal text-vybly-ink sm:text-5xl">
            Outfit Studio
          </h1>
          <p className="mt-2 text-[13px] text-vybly-muted">
            Compose a head-to-toe look pairing a dress or separates with shoes, bags, and jewelry.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={handleShuffle} disabled={loading} className="btn-secondary">
            <Shuffle className="h-3.5 w-3.5" strokeWidth={1.5} />
            Shuffle Unlocked
          </button>
          <button
            onClick={handleAddFullOutfit}
            disabled={addingAll || !items.length}
            className="btn-primary"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} />
            {addingAll ? 'Adding...' : 'Add Full Look'}
          </button>
        </div>
      </div>

      {/* Mode & Mood Bar */}
      <div className="mt-8 space-y-5 border-b border-vybly-border pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex border border-vybly-border bg-vybly-cream">
            <button
              onClick={() => handleModeSwitch('dress')}
              className={`px-5 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors ${
                mode === 'dress'
                  ? 'bg-vybly-ink text-vybly-ivory font-medium'
                  : 'text-vybly-muted hover:text-vybly-ink'
              }`}
            >
              Dress Look
            </button>
            <button
              onClick={() => handleModeSwitch('separates')}
              className={`px-5 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors ${
                mode === 'separates'
                  ? 'bg-vybly-ink text-vybly-ivory font-medium'
                  : 'text-vybly-muted hover:text-vybly-ink'
              }`}
            >
              Top + Bottom
            </button>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] tracking-[0.06em] uppercase text-vybly-muted">
            <input
              type="checkbox"
              checked={includeOuterwear}
              onChange={(e) => setIncludeOuterwear(e.target.checked)}
              className="h-3.5 w-3.5 accent-vybly-plum"
            />
            Include outerwear layer
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] uppercase tracking-[0.14em] text-vybly-subtle">
            Mood:
          </span>
          {aesthetics.map((aes) => {
            const isActive = activeBlend.some((b) => b.slug === aes.slug);
            return (
              <button
                key={aes.slug}
                onClick={() => handleQuickMood(aes.slug)}
                className={`border px-3 py-1 text-[11px] tracking-[0.06em] transition-colors ${
                  isActive
                    ? 'border-vybly-ink bg-vybly-ink text-vybly-ivory'
                    : 'border-vybly-border text-vybly-charcoal hover:border-vybly-plum'
                }`}
              >
                {aes.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Layout */}
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: mode === 'dress' ? 5 : 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[3/4] animate-pulse bg-vybly-blush/50" />
                  <div className="h-4 w-2/3 animate-pulse bg-vybly-border/60" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const isLocked = Boolean(lockedSlots[item.slot]);
                const p = item.product;

                return (
                  <article key={item.slot} className="group flex flex-col">
                    <div
                      className={`relative aspect-[3/4] overflow-hidden border bg-vybly-blush/40 ${
                        isLocked ? 'border-vybly-plum ring-1 ring-vybly-plum' : 'border-vybly-border'
                      }`}
                    >
                      <Link to={`/products/${p.slug}`} className="block h-full w-full">
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                      </Link>

                      <span className="pointer-events-none absolute left-3 top-3 bg-vybly-ivory/92 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-vybly-ink">
                        {SLOT_LABELS[item.slot] || item.slot}
                      </span>

                      <button
                        onClick={() => toggleLock(item.slot, p.id)}
                        className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                          isLocked
                            ? 'bg-vybly-ink text-vybly-ivory'
                            : 'bg-vybly-ivory/85 text-vybly-ink hover:bg-vybly-ivory'
                        }`}
                        title={isLocked ? 'Unlock piece' : 'Lock piece'}
                        aria-label={isLocked ? 'Unlock piece' : 'Lock piece'}
                      >
                        {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>

                      <span className="pointer-events-none absolute bottom-3 left-3 bg-vybly-ivory/90 px-2 py-0.5 text-[10px] tracking-[0.08em] uppercase text-vybly-charcoal">
                        {item.matchScore}% match
                      </span>
                    </div>

                    <div className="mt-3 flex flex-1 flex-col">
                      <Link to={`/products/${p.slug}`}>
                        <h3 className="line-clamp-1 font-display text-lg font-normal text-vybly-ink group-hover:text-vybly-plum transition-colors">
                          {p.name}
                        </h3>
                      </Link>
                      <p className="text-[11px] uppercase tracking-[0.1em] text-vybly-subtle">
                        {p.brand}
                      </p>

                      <div className="mt-auto flex items-center justify-between pt-2.5">
                        <span className="text-[13px] text-vybly-charcoal">
                          {formatPrice(p.price)}
                        </span>
                        <button
                          onClick={() => handleOpenSwap(item.slot, p.id)}
                          className="inline-flex items-center gap-1 border border-vybly-border px-2.5 py-1 text-[10px] uppercase tracking-[0.1em] text-vybly-ink hover:border-vybly-plum hover:text-vybly-plum transition-colors"
                        >
                          <RefreshCw className="h-3 w-3" /> Swap
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 border border-vybly-border bg-vybly-cream p-6 space-y-6">
            <div>
              <p className="editorial-kicker">Outfit Harmony</p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-display text-4xl text-vybly-ink">
                  {outfit?.averageMatchScore || 0}%
                </span>
                <span className="text-[11px] uppercase tracking-[0.12em] text-vybly-plum">
                  {items.length} pieces
                </span>
              </div>
              <div className="mt-3 h-2 w-full" style={{ background: activeGradient }} />
            </div>

            <div>
              <p className="editorial-kicker">Color Story</p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {(outfit?.palette || []).slice(0, 4).map((hex) => (
                  <div key={hex} className="space-y-1">
                    <div
                      className="h-8 w-full border border-vybly-border"
                      style={{ backgroundColor: hex }}
                    />
                    <div className="text-center text-[10px] uppercase text-vybly-subtle">{hex}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="editorial-kicker">Budget Limit</span>
                <span className="font-medium text-vybly-ink">{formatPrice(budget)}</span>
              </div>
              <input
                type="range"
                min={5000}
                max={30000}
                step={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                onMouseUp={(e) => fetchOutfit({ budget: Number(e.target.value) })}
                onTouchEnd={(e) => fetchOutfit({ budget: Number(e.target.value) })}
                className="vibe-slider mt-3 w-full"
              />
              <div className="mt-3 h-[3px] w-full bg-vybly-border">
                <div
                  className={`h-full transition-all ${
                    outfit?.isOverBudget ? 'bg-rose-500' : 'bg-vybly-plum'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-[12px]">
                <span className="text-vybly-muted">Total: {formatPrice(total)}</span>
                <span className={outfit?.isOverBudget ? 'text-rose-600' : 'text-vybly-plum'}>
                  {outfit?.isOverBudget
                    ? `${formatPrice(Math.abs(remaining))} over`
                    : `${formatPrice(remaining)} remaining`}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-t border-vybly-border pt-4">
              {items.map((item) => (
                <div key={item.slot} className="flex items-baseline justify-between text-[12px]">
                  <span className="truncate pr-2 text-vybly-muted">
                    <span className="capitalize text-vybly-ink">{SLOT_LABELS[item.slot] || item.slot}:</span>{' '}
                    {item.product.name}
                  </span>
                  <span className="shrink-0 text-vybly-charcoal">
                    {formatPrice(item.product.price)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <button
                onClick={handleAddFullOutfit}
                disabled={addingAll || !items.length}
                className="btn-primary w-full py-3"
              >
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} />
                {addingAll ? 'Adding look...' : `Add Full Look (${formatPrice(total)})`}
              </button>
              <button onClick={handleShuffle} className="btn-secondary w-full">
                Try Another Pairing
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Swap Modal */}
      {swapSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-vybly-ink/40 p-4 backdrop-blur-[2px]"
          onClick={() => setSwapSlot(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-3xl overflow-y-auto border border-vybly-border bg-vybly-ivory p-6 sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-vybly-border pb-4">
              <div>
                <p className="editorial-kicker">Alternatives</p>
                <h2 className="mt-1 font-display text-3xl text-vybly-ink">
                  Swap {SLOT_LABELS[swapSlot.slot] || swapSlot.slot}
                </h2>
              </div>
              <button
                onClick={() => setSwapSlot(null)}
                className="flex h-8 w-8 items-center justify-center text-vybly-muted hover:text-vybly-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingAlts ? (
              <div className="py-12 text-center text-sm text-vybly-muted">Finding alternatives...</div>
            ) : (
              <div className="mt-6 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
                {alternatives.map((alt) => (
                  <button
                    key={alt.id}
                    onClick={() => handlePickAlternative(swapSlot.slot, alt)}
                    className="group flex flex-col border border-vybly-border bg-vybly-cream text-left transition-colors hover:border-vybly-plum"
                  >
                    <div className="relative aspect-[3/4] overflow-hidden bg-vybly-blush/40">
                      <img
                        src={alt.image_url}
                        alt={alt.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <span className="absolute left-2 top-2 bg-vybly-ivory/90 px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] text-vybly-ink">
                        {alt.matchScore}% match
                      </span>
                    </div>
                    <div className="p-3">
                      <div className="line-clamp-1 font-display text-base text-vybly-ink">
                        {alt.name}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[12px]">
                        <span className="text-vybly-charcoal">{formatPrice(alt.price)}</span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] uppercase tracking-[0.1em] text-vybly-plum">
                          <Check className="h-3 w-3" /> Select
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
