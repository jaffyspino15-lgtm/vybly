import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Footprints,
  Gem,
  Glasses,
  Layers,
  Lock,
  RefreshCw,
  Scissors,
  Shirt,
  ShoppingBag,
  Shuffle,
  Unlock,
  Waves,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';
import AestheticIcon from '../components/AestheticIcon.jsx';

const SLOT_META = {
  dress: { label: 'Dress', icon: Shirt, accent: 'from-pink-100 to-violet-100' },
  top: { label: 'Top', icon: Layers, accent: 'from-violet-100 to-sky-100' },
  bottom: { label: 'Bottom', icon: Scissors, accent: 'from-amber-100 to-pink-100' },
  outerwear: { label: 'Layer / Coat', icon: Layers, accent: 'from-slate-100 to-amber-100' },
  shoes: { label: 'Shoes', icon: Footprints, accent: 'from-rose-100 to-amber-100' },
  bag: { label: 'Bag', icon: ShoppingBag, accent: 'from-violet-100 to-pink-100' },
  jewelry: { label: 'Jewelry', icon: Gem, accent: 'from-amber-100 to-yellow-100' },
  accessory: { label: 'Accessory', icon: Glasses, accent: 'from-sky-100 to-emerald-100' },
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

  const [mode, setMode] = useState('dress'); // 'dress' | 'separates'
  const [includeOuterwear, setIncludeOuterwear] = useState(false);
  const [budget, setBudget] = useState(240);
  const [lockedSlots, setLockedSlots] = useState({});
  const [excludeIds, setExcludeIds] = useState([]);
  const [outfit, setOutfit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingAll, setAddingAll] = useState(false);

  // Swap modal state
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
      if (next[slot]) {
        delete next[slot];
      } else {
        next[slot] = productId;
      }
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
    showToast(`Locked ${product.name} into your outfit`);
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
    if (!requireAuthAction('Sign in to add the complete outfit to your cart')) return;
    setAddingAll(true);
    try {
      for (const item of outfit.slots) {
        await addToCart(item.product.id, 1, Boolean(lockedSlots[item.slot]));
      }
      showToast(`Added complete ${outfit.slots.length}-piece outfit to cart`);
    } finally {
      setAddingAll(false);
    }
  };

  const items = outfit?.slots || [];
  const total = outfit?.total || 0;
  const remaining = outfit?.remaining ?? budget;
  const pct = Math.min(100, Math.round((total / Math.max(1, budget)) * 100));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip-soft">
            <Shirt className="h-3.5 w-3.5 text-pink-500" />
            Complete Look Studio
          </span>
          <h1 className="mt-2 text-3xl font-bold text-vybly-ink sm:text-4xl">
            Build a Whole Outfit
          </h1>
          <p className="mt-1 text-sm text-vybly-muted">
            Auto-pair a dress or top &amp; bottom with matching shoes, bag, jewelry, and accessories for your exact vibe.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={handleShuffle} disabled={loading} className="btn-secondary">
            <Shuffle className="h-4 w-4 text-violet-600" />
            Shuffle Unlocked
          </button>
          <button
            onClick={handleAddFullOutfit}
            disabled={addingAll || !items.length}
            className="btn-primary"
          >
            <ShoppingBag className="h-4 w-4" />
            {addingAll ? 'Adding outfit...' : 'Add Full Outfit to Cart'}
          </button>
        </div>
      </div>

      {/* Controls bar */}
      <div className="mt-6 rounded-3xl glass-panel p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Dress vs Top + Bottom */}
          <div className="inline-flex rounded-full bg-violet-100/70 p-1">
            <button
              onClick={() => handleModeSwitch('dress')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                mode === 'dress'
                  ? 'bg-vybly-ink text-white shadow-sm'
                  : 'text-vybly-muted hover:text-vybly-ink'
              }`}
            >
              <Shirt className="h-3.5 w-3.5" />
              Dress Look
            </button>
            <button
              onClick={() => handleModeSwitch('separates')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                mode === 'separates'
                  ? 'bg-vybly-ink text-white shadow-sm'
                  : 'text-vybly-muted hover:text-vybly-ink'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Top + Bottom Look
            </button>
          </div>

          {/* Optional Layer Toggle */}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-bold text-vybly-ink border border-violet-200/70">
            <input
              type="checkbox"
              checked={includeOuterwear}
              onChange={(e) => setIncludeOuterwear(e.target.checked)}
              className="h-4 w-4 accent-violet-600"
            />
            Add coat / cardigan layer
          </label>
        </div>

        {/* Vibe quick selector */}
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-vybly-muted">
            Style by vibe preference
          </p>
          <div className="flex flex-wrap gap-1.5">
            {aesthetics.map((aes) => {
              const isActive = activeBlend.some((b) => b.slug === aes.slug);
              return (
                <button
                  key={aes.slug}
                  onClick={() => handleQuickMood(aes.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-vybly-ink text-white shadow-sm'
                      : 'bg-white/80 text-vybly-ink border border-violet-100 hover:bg-white'
                  }`}
                >
                  <AestheticIcon slug={aes.slug} className="h-3.5 w-3.5" />
                  {aes.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Outfit Slots Grid */}
        <div className="lg:col-span-8">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: mode === 'dress' ? 5 : 6 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-3xl bg-white/60 border border-white" />
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const meta = SLOT_META[item.slot] || SLOT_META.accessory;
                const Icon = meta.icon;
                const isLocked = Boolean(lockedSlots[item.slot]);
                const p = item.product;

                return (
                  <div
                    key={item.slot}
                    className={`glass-card group flex flex-col overflow-hidden rounded-3xl ${
                      isLocked ? 'ring-2 ring-violet-500/80' : ''
                    }`}
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-violet-50">
                      <Link to={`/products/${p.slug}`} className="block h-full w-full">
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>

                      {/* Slot label pill */}
                      <div
                        className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r ${meta.accent} px-2.5 py-1 text-[11px] font-bold text-vybly-ink shadow-sm backdrop-blur-md`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {meta.label}
                      </div>

                      {/* Lock button */}
                      <button
                        onClick={() => toggleLock(item.slot, p.id)}
                        className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-md transition ${
                          isLocked
                            ? 'bg-vybly-ink text-white'
                            : 'bg-white/85 text-vybly-ink hover:bg-white'
                        }`}
                        title={isLocked ? 'Unlock piece' : 'Lock piece'}
                        aria-label={isLocked ? 'Unlock piece' : 'Lock piece'}
                      >
                        {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>

                      {/* Vibe match pill */}
                      <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-vybly-ink">
                        <Waves className="h-3 w-3 text-violet-600" />
                        {item.matchScore}% vibe
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <Link to={`/products/${p.slug}`}>
                        <h3 className="line-clamp-1 font-display text-sm font-bold text-vybly-ink group-hover:text-violet-700">
                          {p.name}
                        </h3>
                      </Link>
                      <p className="mt-0.5 line-clamp-1 text-xs text-vybly-muted">{p.brand}</p>

                      <div className="mt-auto flex items-center justify-between pt-3">
                        <span className="text-base font-extrabold text-vybly-ink">
                          {formatPrice(p.price)}
                        </span>
                        <button
                          onClick={() => handleOpenSwap(item.slot, p.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-white/85 px-2.5 py-1 text-[11px] font-bold text-violet-700 hover:bg-violet-50 transition"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Swap
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Outfit Summary Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-4xl glass-panel p-6 space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
                Outfit Harmony
              </span>
              <div className="mt-1 flex items-end justify-between">
                <span className="text-3xl font-extrabold text-vybly-ink">
                  {outfit?.averageMatchScore || 0}%
                </span>
                <span className="text-xs font-semibold text-violet-700">
                  {items.length}-piece {mode === 'dress' ? 'dress look' : 'separates look'}
                </span>
              </div>
              <div
                className="mt-3 h-3 w-full rounded-full"
                style={{ background: activeGradient }}
              />
            </div>

            {/* Dominant Palette */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
                Outfit Color Palette
              </div>
              <div className="mt-2 flex gap-2">
                {(outfit?.palette || []).map((hex) => (
                  <div
                    key={hex}
                    className="flex flex-1 flex-col items-center gap-1"
                  >
                    <span
                      className="h-9 w-full rounded-xl border border-white shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-[10px] font-semibold text-vybly-muted">{hex}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Budget slider */}
            <div>
              <div className="flex items-center justify-between text-sm font-bold text-vybly-ink">
                <span>Outfit Budget</span>
                <span>{formatPrice(budget)}</span>
              </div>
              <input
                type="range"
                min={120}
                max={550}
                step={10}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                onMouseUp={(e) => fetchOutfit({ budget: Number(e.target.value) })}
                onTouchEnd={(e) => fetchOutfit({ budget: Number(e.target.value) })}
                className="vibe-slider mt-2 w-full"
              />
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-violet-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    outfit?.isOverBudget
                      ? 'bg-gradient-to-r from-rose-400 to-pink-500'
                      : 'bg-gradient-to-r from-violet-500 via-pink-400 to-emerald-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs font-semibold">
                <span className="text-vybly-muted">Total: {formatPrice(total)}</span>
                <span className={outfit?.isOverBudget ? 'text-rose-600' : 'text-emerald-700'}>
                  {outfit?.isOverBudget
                    ? `${formatPrice(Math.abs(remaining))} over`
                    : `${formatPrice(remaining)} left`}
                </span>
              </div>
            </div>

            {/* Breakdown */}
            <div className="space-y-1.5 border-t border-white/70 pt-4">
              {items.map((item) => (
                <div key={item.slot} className="flex items-center justify-between text-xs">
                  <span className="truncate pr-2 text-vybly-muted">
                    <span className="font-bold capitalize text-vybly-ink">{item.slot}:</span>{' '}
                    {item.product.name}
                  </span>
                  <span className="shrink-0 font-bold text-vybly-ink">
                    {formatPrice(item.product.price)}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={handleAddFullOutfit}
              disabled={addingAll || !items.length}
              className="btn-primary w-full py-3"
            >
              <ShoppingBag className="h-4 w-4" />
              {addingAll ? 'Adding outfit...' : `Add Outfit (${formatPrice(total)})`}
            </button>
            <button onClick={handleShuffle} className="btn-secondary w-full !py-2.5">
              <Shuffle className="h-4 w-4 text-violet-600" />
              Try Another Combination
            </button>
          </div>
        </div>
      </div>

      {/* Swap Alternative Modal */}
      {swapSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-vybly-ink/40 p-4 backdrop-blur-sm"
          onClick={() => setSwapSlot(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-4xl glass-panel bg-white/95 p-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-violet-100">
              <div>
                <h2 className="text-xl font-bold capitalize text-vybly-ink">
                  Swap {SLOT_META[swapSlot.slot]?.label || swapSlot.slot}
                </h2>
                <p className="text-xs text-vybly-muted">
                  Ranked by your current vibe blend — picking one locks it in place.
                </p>
              </div>
              <button
                onClick={() => setSwapSlot(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-50 text-vybly-ink hover:bg-violet-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingAlts ? (
              <div className="py-12 text-center text-sm text-vybly-muted">Finding matches...</div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {alternatives.map((alt) => (
                  <button
                    key={alt.id}
                    onClick={() => handlePickAlternative(swapSlot.slot, alt)}
                    className="group glass-card flex flex-col overflow-hidden rounded-2xl text-left"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-violet-50">
                      <img
                        src={alt.image_url}
                        alt={alt.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-vybly-ink">
                        {alt.matchScore}% vibe
                      </span>
                    </div>
                    <div className="p-3">
                      <div className="line-clamp-1 text-xs font-bold text-vybly-ink">{alt.name}</div>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-sm font-extrabold text-vybly-ink">
                          {formatPrice(alt.price)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-violet-700">
                          <Check className="h-3 w-3" /> Pick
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
