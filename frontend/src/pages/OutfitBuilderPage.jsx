import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, RefreshCw, Search, ShoppingBag, Shuffle, Unlock, X } from 'lucide-react';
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

const OCCASION_PRESETS = [
  {
    id: 'evening',
    label: 'Evening Gala',
    mode: 'dress',
    includeOuterwear: false,
    includeAccessory: false,
    budget: 14000,
    blend: [{ slug: 'minimalist', percentage: 60 }, { slug: 'futuristic', percentage: 40 }],
  },
  {
    id: 'brunch',
    label: 'Brunch Date',
    mode: 'dress',
    includeOuterwear: false,
    includeAccessory: true,
    budget: 12000,
    blend: [{ slug: 'soft-girl', percentage: 60 }, { slug: 'cottagecore', percentage: 40 }],
  },
  {
    id: 'office',
    label: 'Chic Office',
    mode: 'separates',
    includeOuterwear: true,
    includeAccessory: false,
    budget: 17000,
    blend: [{ slug: 'minimalist', percentage: 65 }, { slug: 'dark-academia', percentage: 35 }],
  },
  {
    id: 'weekend',
    label: 'Weekend Escape',
    mode: 'separates',
    includeOuterwear: false,
    includeAccessory: true,
    budget: 12000,
    blend: [{ slug: 'cottagecore', percentage: 55 }, { slug: 'scandinavian', percentage: 45 }],
  },
  {
    id: 'autumn',
    label: 'City Autumn',
    mode: 'dress',
    includeOuterwear: true,
    includeAccessory: true,
    budget: 19000,
    blend: [{ slug: 'dark-academia', percentage: 60 }, { slug: 'cozy', percentage: 40 }],
  },
];

export default function OutfitBuilderPage() {
  const {
    aesthetics,
    activeBlend,
    activeGradient,
    setActiveBlend,
    addMultipleToCart,
    showToast,
  } = useApp();

  const [mode, setMode] = useState('dress');
  const [includeOuterwear, setIncludeOuterwear] = useState(false);
  const [includeAccessory, setIncludeAccessory] = useState(true);
  const [budget, setBudget] = useState(14000);
  const [lockedSlots, setLockedSlots] = useState({});
  const [excludeIds, setExcludeIds] = useState([]);
  const [outfit, setOutfit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingAll, setAddingAll] = useState(false);
  const [activePreset, setActivePreset] = useState('');

  const [swapSlot, setSwapSlot] = useState(null);
  const [alternatives, setAlternatives] = useState([]);
  const [loadingAlts, setLoadingAlts] = useState(false);
  const [swapQuery, setSwapQuery] = useState('');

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
          includeAccessory: overrides.includeAccessory ?? includeAccessory,
        });
        setOutfit(res.outfit);
      } catch {
        showToast('Could not assemble outfit', 'info');
      } finally {
        setLoading(false);
      }
    },
    [mode, budget, activeBlend, lockedSlots, excludeIds, includeOuterwear, includeAccessory, showToast]
  );

  useEffect(() => {
    fetchOutfit();
  }, [mode, includeOuterwear, includeAccessory, activeBlend]);

  const applyPreset = async (preset) => {
    setActivePreset(preset.id);
    setMode(preset.mode);
    setIncludeOuterwear(preset.includeOuterwear);
    setIncludeAccessory(preset.includeAccessory);
    setBudget(preset.budget);
    setLockedSlots({});
    setExcludeIds([]);
    await setActiveBlend(preset.blend);
    fetchOutfit({
      mode: preset.mode,
      includeOuterwear: preset.includeOuterwear,
      includeAccessory: preset.includeAccessory,
      budget: preset.budget,
      blend: preset.blend,
      lockedSlots: {},
      excludeIds: [],
    });
    showToast(`Styled for ${preset.label}`);
  };

  const handleModeSwitch = (nextMode) => {
    if (nextMode === mode) return;
    setActivePreset('');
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
    setSwapQuery('');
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

  const filteredAlternatives = useMemo(() => {
    const q = swapQuery.trim().toLowerCase();
    if (!q) return alternatives;
    return alternatives.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.brand || '').toLowerCase().includes(q) ||
        (a.description || '').toLowerCase().includes(q)
    );
  }, [alternatives, swapQuery]);

  const handlePickAlternative = (slot, product) => {
    const nextLocked = { ...lockedSlots, [slot]: product.id };
    setLockedSlots(nextLocked);
    setSwapSlot(null);
    fetchOutfit({ lockedSlots: nextLocked });
    showToast(`Locked ${product.name}`);
  };

  const handleQuickMood = async (slug) => {
    setActivePreset('');
    const nextBlend = [{ slug, percentage: 100 }];
    setLockedSlots({});
    setExcludeIds([]);
    await setActiveBlend(nextBlend);
    showToast(`Styled for ${slug.replace('-', ' ')}`);
  };

  const handleAddFullOutfit = async () => {
    if (!outfit?.slots?.length) return;
    setAddingAll(true);
    try {
      await addMultipleToCart(
        outfit.slots.map((item) => ({
          productId: item.product.id,
          isLocked: Boolean(lockedSlots[item.slot]),
        })),
        'outfit pieces'
      );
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
          <h1 className="mt-2 font-display text-4xl font-medium text-vybly-text sm:text-5xl">
            Outfit Studio
          </h1>
          <p className="mt-2 text-[13px] text-vybly-muted">
            Start from an occasion preset or lock favorites, swap pieces, and fit everything to your budget.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={handleShuffle} disabled={loading} className="btn-secondary">
            <Shuffle className="h-3.5 w-3.5 text-vybly-primary" strokeWidth={1.6} />
            Shuffle Unlocked
          </button>
          <button
            onClick={handleAddFullOutfit}
            disabled={addingAll || !items.length}
            className="btn-primary"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
            {addingAll ? 'Adding...' : 'Add Full Look'}
          </button>
        </div>
      </div>

      {/* Presets + Controls Card */}
      <div className="mt-8 space-y-5 border border-vybly-border bg-vybly-card p-5 sm:p-6">
        {/* Occasion Presets */}
        <div>
          <p className="mb-2.5 text-[11px] uppercase tracking-[0.14em] text-vybly-muted">
            One-Tap Occasion Presets
          </p>
          <div className="flex flex-wrap gap-2">
            {OCCASION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset)}
                className={`border px-3.5 py-1.5 text-[11px] font-medium tracking-[0.06em] transition-colors ${
                  activePreset === preset.id
                    ? 'border-vybly-primary bg-vybly-primary text-vybly-bg'
                    : 'border-vybly-border bg-vybly-accent text-vybly-text hover:border-vybly-primary'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode & Slot Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-vybly-border pt-4">
          <div className="inline-flex border border-vybly-border bg-vybly-bg">
            <button
              onClick={() => handleModeSwitch('dress')}
              className={`px-5 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors ${
                mode === 'dress'
                  ? 'bg-vybly-primary text-vybly-bg font-medium'
                  : 'text-vybly-muted hover:text-vybly-text'
              }`}
            >
              Dress Look
            </button>
            <button
              onClick={() => handleModeSwitch('separates')}
              className={`px-5 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors ${
                mode === 'separates'
                  ? 'bg-vybly-primary text-vybly-bg font-medium'
                  : 'text-vybly-muted hover:text-vybly-text'
              }`}
            >
              Top + Bottom
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-vybly-text">
              <input
                type="checkbox"
                checked={includeOuterwear}
                onChange={(e) => setIncludeOuterwear(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#79536b]"
              />
              Outerwear layer
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-vybly-text">
              <input
                type="checkbox"
                checked={includeAccessory}
                onChange={(e) => setIncludeAccessory(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#79536b]"
              />
              Eyewear
            </label>
          </div>
        </div>

        {/* Mood Quick Bar */}
        <div className="flex flex-wrap items-center gap-2 border-t border-vybly-border pt-4">
          <span className="mr-1 text-[11px] uppercase tracking-[0.14em] text-vybly-muted">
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
                    ? 'border-vybly-primary bg-vybly-primary text-vybly-bg'
                    : 'border-vybly-border bg-vybly-bg text-vybly-text hover:bg-vybly-accent'
                }`}
              >
                {aes.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: mode === 'dress' ? 5 : 6 }).map((_, i) => (
                <div key={i} className="border border-vybly-border bg-vybly-card p-3 space-y-3">
                  <div className="aspect-[3/4] animate-pulse bg-vybly-accent/60" />
                  <div className="h-4 w-2/3 animate-pulse bg-vybly-border/60" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const isLocked = Boolean(lockedSlots[item.slot]);
                const p = item.product;

                return (
                  <article
                    key={item.slot}
                    className={`group flex flex-col border bg-vybly-card transition-all ${
                      isLocked
                        ? 'border-vybly-primary ring-1 ring-vybly-primary'
                        : 'border-vybly-border hover:border-vybly-primary'
                    }`}
                  >
                    <div className="relative aspect-[3/4] overflow-hidden bg-vybly-bg">
                      <Link to={`/products/${p.slug}`} className="block h-full w-full">
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                      </Link>

                      <span className="pointer-events-none absolute left-2.5 top-2.5 border border-vybly-border bg-vybly-accent/95 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-vybly-text">
                        {SLOT_LABELS[item.slot] || item.slot}
                      </span>

                      <button
                        onClick={() => toggleLock(item.slot, p.id)}
                        className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                          isLocked
                            ? 'border-vybly-primary bg-vybly-primary text-vybly-bg'
                            : 'border-vybly-border bg-vybly-bg/90 text-vybly-text hover:bg-vybly-accent'
                        }`}
                        title={isLocked ? 'Unlock piece' : 'Lock piece'}
                        aria-label={isLocked ? 'Unlock piece' : 'Lock piece'}
                      >
                        {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>

                      <span className="pointer-events-none absolute bottom-2.5 left-2.5 border border-vybly-border bg-vybly-bg/92 px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] text-vybly-text">
                        {item.matchScore}% match
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-3.5">
                      <Link to={`/products/${p.slug}`}>
                        <h3 className="line-clamp-1 font-display text-lg font-medium text-vybly-text group-hover:text-vybly-primary transition-colors">
                          {p.name}
                        </h3>
                      </Link>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-vybly-muted">
                        {p.brand}
                      </p>

                      <div className="mt-auto flex items-center justify-between pt-3">
                        <span className="text-[13px] font-medium text-vybly-text">
                          {formatPrice(p.price)}
                        </span>
                        <button
                          onClick={() => handleOpenSwap(item.slot, p.id)}
                          className="inline-flex items-center gap-1 border border-vybly-border bg-vybly-bg px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-vybly-text hover:bg-vybly-accent transition-colors"
                        >
                          <RefreshCw className="h-3 w-3 text-vybly-primary" /> Swap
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
          <div className="sticky top-24 border border-vybly-border bg-vybly-card p-6 space-y-6">
            <div>
              <p className="editorial-kicker">Outfit Harmony</p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-display text-4xl font-medium text-vybly-text">
                  {outfit?.averageMatchScore || 0}%
                </span>
                <span className="chip-soft">{items.length} pieces</span>
              </div>
              <div className="mt-3 h-2 w-full border border-vybly-border" style={{ background: activeGradient }} />
            </div>

            <div>
              <p className="editorial-kicker">Color Palette</p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {(outfit?.palette || []).slice(0, 4).map((hex) => (
                  <div key={hex} className="space-y-1">
                    <div
                      className="h-8 w-full border border-vybly-border"
                      style={{ backgroundColor: hex }}
                    />
                    <div className="text-center text-[10px] uppercase text-vybly-muted">{hex}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="editorial-kicker">Budget Limit</span>
                <span className="font-medium text-vybly-text">{formatPrice(budget)}</span>
              </div>
              <input
                type="range"
                min={6000}
                max={30000}
                step={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                onMouseUp={(e) => fetchOutfit({ budget: Number(e.target.value) })}
                onTouchEnd={(e) => fetchOutfit({ budget: Number(e.target.value) })}
                className="vibe-slider mt-3 w-full"
              />
              <div className="mt-3 h-1.5 w-full bg-vybly-accent border border-vybly-border">
                <div
                  className={`h-full transition-all ${
                    outfit?.isOverBudget ? 'bg-rose-500' : 'bg-vybly-primary'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-[12px]">
                <span className="text-vybly-muted">Total: {formatPrice(total)}</span>
                <span className={outfit?.isOverBudget ? 'text-rose-700 font-medium' : 'text-vybly-primary font-medium'}>
                  {outfit?.isOverBudget
                    ? `${formatPrice(Math.abs(remaining))} over`
                    : `${formatPrice(remaining)} left`}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-t border-vybly-border pt-4">
              {items.map((item) => (
                <div key={item.slot} className="flex items-baseline justify-between text-[12px]">
                  <span className="truncate pr-2 text-vybly-muted">
                    <span className="font-medium capitalize text-vybly-text">
                      {SLOT_LABELS[item.slot] || item.slot}:
                    </span>{' '}
                    {item.product.name}
                  </span>
                  <span className="shrink-0 text-vybly-text">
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
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
                {addingAll ? 'Adding look...' : `Add Full Look (${formatPrice(total)})`}
              </button>
              <button onClick={handleShuffle} className="btn-secondary w-full">
                Try Another Pairing
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Swap Modal with Search */}
      {swapSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-vybly-text/45 p-4 backdrop-blur-[2px]"
          onClick={() => setSwapSlot(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-3xl overflow-y-auto border border-vybly-border bg-vybly-bg p-6 sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-vybly-border pb-4">
              <div>
                <p className="editorial-kicker">Alternatives</p>
                <h2 className="mt-1 font-display text-3xl text-vybly-text">
                  Swap {SLOT_LABELS[swapSlot.slot] || swapSlot.slot}
                </h2>
              </div>
              <button
                onClick={() => setSwapSlot(null)}
                className="flex h-8 w-8 items-center justify-center text-vybly-muted hover:text-vybly-text"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-4">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" />
              <input
                type="text"
                value={swapQuery}
                onChange={(e) => setSwapQuery(e.target.value)}
                placeholder={`Filter ${SLOT_LABELS[swapSlot.slot]?.toLowerCase() || 'pieces'} by color, style, or brand...`}
                className="input-soft pl-10"
              />
            </div>

            {loadingAlts ? (
              <div className="py-12 text-center text-sm text-vybly-muted">Finding matches...</div>
            ) : filteredAlternatives.length === 0 ? (
              <div className="py-12 text-center text-sm text-vybly-muted">No matching alternatives found.</div>
            ) : (
              <div className="mt-6 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
                {filteredAlternatives.map((alt) => (
                  <button
                    key={alt.id}
                    onClick={() => handlePickAlternative(swapSlot.slot, alt)}
                    className="group flex flex-col border border-vybly-border bg-vybly-card text-left transition-colors hover:border-vybly-primary"
                  >
                    <div className="relative aspect-[3/4] overflow-hidden bg-vybly-bg">
                      <img
                        src={alt.image_url}
                        alt={alt.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <span className="absolute left-2 top-2 border border-vybly-border bg-vybly-accent/95 px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] text-vybly-text">
                        {alt.matchScore}% match
                      </span>
                    </div>
                    <div className="p-3">
                      <div className="line-clamp-1 font-display text-base font-medium text-vybly-text">
                        {alt.name}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[12px]">
                        <span className="font-medium text-vybly-text">{formatPrice(alt.price)}</span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-vybly-primary">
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
