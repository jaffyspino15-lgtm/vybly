import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Check, Heart, RefreshCw, ShoppingBag, SkipForward, Undo2, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';

const DECK_CATEGORIES = [
  { slug: 'all', label: 'All' },
  { slug: 'dresses', label: 'Dresses' },
  { slug: 'shoes', label: 'Shoes' },
  { slug: 'bags', label: 'Bags' },
  { slug: 'jewelry', label: 'Jewelry' },
  { slug: 'outerwear', label: 'Outerwear' },
];

export default function SwipeDiscoveryPage() {
  const { activeBlend, user, requireAuthAction, addToCart, showToast } = useApp();
  const [fullDeck, setFullDeck] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [skippedLocal, setSkippedLocal] = useState(new Set());
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({ loved: 0, skipped: 0, moreLikeThis: 0, topAesthetics: [] });
  const [loading, setLoading] = useState(true);
  const [lastDir, setLastDir] = useState(0);

  const loadDeck = useCallback(async () => {
    setLoading(true);
    setSkippedLocal(new Set());
    setHistory([]);
    try {
      const res = await api.getDiscoveryDeck(activeBlend);
      setFullDeck(res.deck || []);
      if (res.stats) setStats(res.stats);
    } catch {
      setFullDeck([]);
    } finally {
      setLoading(false);
    }
  }, [activeBlend]);

  useEffect(() => {
    loadDeck();
  }, [loadDeck, user?.id]);

  const deck = useMemo(
    () =>
      fullDeck.filter(
        (item) =>
          !skippedLocal.has(item.id) &&
          (categoryFilter === 'all' || item.category_slug === categoryFilter)
      ),
    [fullDeck, skippedLocal, categoryFilter]
  );

  const current = deck[0];

  const handleAction = useCallback(
    async (action) => {
      if (!current) return;
      // Guests can browse/skip freely; saving/boosting prompts sign-in cleanly
      if (!user && action !== 'skip') {
        requireAuthAction('Sign in to save pieces and train your taste profile');
        return;
      }

      setLastDir(action === 'skip' ? -1 : 1);
      setHistory((prev) => [{ item: current, action }, ...prev.slice(0, 10)]);
      setSkippedLocal((prev) => new Set([...prev, current.id]));

      setStats((prev) => ({
        ...prev,
        loved: prev.loved + (action === 'love' ? 1 : 0),
        skipped: prev.skipped + (action === 'skip' ? 1 : 0),
        moreLikeThis: prev.moreLikeThis + (action === 'more_like_this' ? 1 : 0),
      }));

      if (user) {
        try {
          await api.sendDiscoveryFeedback(current.id, action);
          if (action === 'love') showToast('Saved to favorites');
          else if (action === 'more_like_this') showToast('Boosting similar aesthetics');
        } catch (err) {
          showToast(err.message || 'Could not record preference', 'info');
        }
      }
    },
    [current, user, requireAuthAction, showToast]
  );

  const handleUndo = () => {
    if (!history.length) return;
    const [last, ...rest] = history;
    setHistory(rest);
    setSkippedLocal((prev) => {
      const next = new Set(prev);
      next.delete(last.item.id);
      return next;
    });
    setStats((prev) => ({
      ...prev,
      loved: Math.max(0, prev.loved - (last.action === 'love' ? 1 : 0)),
      skipped: Math.max(0, prev.skipped - (last.action === 'skip' ? 1 : 0)),
      moreLikeThis: Math.max(0, prev.moreLikeThis - (last.action === 'more_like_this' ? 1 : 0)),
    }));
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowLeft') handleAction('skip');
      else if (e.key === 'ArrowRight') handleAction('love');
      else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleAction('more_like_this');
      } else if (e.key === 'z' || e.key === 'Backspace') {
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAction, history.length]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:px-8">
      <div className="text-center">
        <p className="editorial-kicker">Taste Curation</p>
        <h1 className="mt-2 font-display text-4xl font-medium text-vybly-text sm:text-5xl">
          Style Discovery
        </h1>
        <p className="mt-2 text-[13px] text-vybly-muted">
          Use tap controls or arrow keys (← pass, ↑ boost, → save) to shape your recommendations.
        </p>
      </div>

      {/* Category Filter */}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {DECK_CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            onClick={() => setCategoryFilter(cat.slug)}
            className={`border px-3 py-1 text-[11px] uppercase tracking-[0.1em] transition-colors ${
              categoryFilter === cat.slug
                ? 'border-vybly-primary bg-vybly-primary text-vybly-bg font-medium'
                : 'border-vybly-border bg-vybly-card text-vybly-text hover:bg-vybly-accent'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Counters */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-[11px] uppercase tracking-[0.12em] text-vybly-muted">
        <span className="inline-flex items-center gap-1.5">
          <Heart className="h-3.5 w-3.5 text-vybly-primary" /> {stats.loved} saved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-vybly-primary" /> {stats.moreLikeThis} boosted
        </span>
        <span className="inline-flex items-center gap-1.5">
          <SkipForward className="h-3.5 w-3.5 text-vybly-muted" /> {stats.skipped} passed
        </span>
        <span className="text-vybly-text font-medium">{deck.length} left</span>
      </div>

      {/* Card Stack */}
      <div className="relative mx-auto mt-7 flex h-[540px] max-w-sm items-center justify-center">
        {loading ? (
          <div className="h-full w-full animate-pulse border border-vybly-border bg-vybly-card" />
        ) : !current ? (
          <div className="w-full border border-vybly-border bg-vybly-card p-12 text-center">
            <h3 className="font-display text-2xl text-vybly-text">You&apos;ve seen every piece</h3>
            <p className="mt-2 text-[13px] text-vybly-muted">
              Switch categories or reload the deck to continue exploring.
            </p>
            <button onClick={loadDeck} className="btn-primary mt-6">
              <RefreshCw className="h-3.5 w-3.5" /> Reload Deck
            </button>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0, x: 0, rotate: 0 }}
              exit={{
                opacity: 0,
                x: lastDir < 0 ? -200 : 200,
                rotate: lastDir < 0 ? -6 : 6,
              }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 flex flex-col overflow-hidden border border-vybly-border bg-vybly-card shadow-card"
            >
              <Link to={`/products/${current.slug}`} className="relative block h-[360px] overflow-hidden bg-vybly-bg">
                <img
                  src={current.image_url}
                  alt={current.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 border border-vybly-border bg-vybly-accent/95 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-vybly-text">
                  {current.matchScore}% match
                </span>
                <div className="absolute bottom-3 left-3 flex gap-1.5">
                  {(current.palette || []).slice(0, 3).map((hex) => (
                    <span
                      key={hex}
                      className="h-3.5 w-3.5 rounded-full border border-vybly-bg"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </Link>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[0.14em] text-vybly-muted">
                      {current.brand} · {current.category_name}
                    </div>
                    <Link to={`/products/${current.slug}`}>
                      <h2 className="mt-1 line-clamp-1 font-display text-2xl font-medium text-vybly-text hover:text-vybly-primary">
                        {current.name}
                      </h2>
                    </Link>
                  </div>
                  <div className="shrink-0 text-[15px] font-medium text-vybly-text">
                    {formatPrice(current.price)}
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-vybly-muted">
                  {current.description}
                </p>
                <div className="mt-auto flex items-center justify-between pt-3 border-t border-vybly-border">
                  <span className="text-[11px] font-medium text-vybly-primary">
                    {current.reasons?.[0] || 'Matched to your mood'}
                  </span>
                  <button
                    onClick={() => addToCart(current.id, 1)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.1em] text-vybly-text hover:text-vybly-primary"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} /> Add
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Action Buttons */}
      <div className="mt-7 flex items-center justify-center gap-4">
        <button
          onClick={handleUndo}
          disabled={!history.length}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-vybly-border bg-vybly-card text-vybly-text transition-colors hover:bg-vybly-accent disabled:opacity-35"
          aria-label="Undo last swipe"
          title="Undo"
        >
          <Undo2 className="h-4 w-4" />
        </button>

        <button
          onClick={() => handleAction('skip')}
          disabled={!current}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-vybly-border bg-vybly-card text-vybly-text transition-colors hover:border-vybly-primary hover:bg-vybly-accent disabled:opacity-40"
          aria-label="Pass"
          title="Pass (←)"
        >
          <X className="h-5 w-5" strokeWidth={1.6} />
        </button>

        <button
          onClick={() => handleAction('more_like_this')}
          disabled={!current}
          className="btn-secondary px-5 py-2.5 disabled:opacity-40"
          title="More like this (↑)"
        >
          More like this
        </button>

        <button
          onClick={() => handleAction('love')}
          disabled={!current}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-vybly-primary text-vybly-bg transition-colors hover:bg-vybly-primary-hover disabled:opacity-40"
          aria-label="Save to favorites"
          title="Save (→)"
        >
          <Heart className="h-5 w-5" strokeWidth={1.6} />
        </button>
      </div>

      {stats.topAesthetics?.length > 0 && (
        <div className="mx-auto mt-10 max-w-md border-t border-vybly-border pt-6 text-center">
          <p className="editorial-kicker">Your Learned Taste</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {stats.topAesthetics.map((a) => (
              <span key={a.slug} className="chip-soft">
                {a.slug.replace('-', ' ')} · {a.score}%
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
