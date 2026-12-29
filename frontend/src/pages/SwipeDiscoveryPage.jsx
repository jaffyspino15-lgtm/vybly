import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, GalleryHorizontalEnd, Heart, RefreshCw, ShoppingBag, SkipForward, Waves, X, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';

export default function SwipeDiscoveryPage() {
  const { activeBlend, user, requireAuthAction, addToCart, showToast } = useApp();
  const [deck, setDeck] = useState([]);
  const [stats, setStats] = useState({ loved: 0, skipped: 0, moreLikeThis: 0, topAesthetics: [] });
  const [loading, setLoading] = useState(true);
  const [lastDir, setLastDir] = useState(0);

  const loadDeck = async () => {
    setLoading(true);
    try {
      const res = await api.getDiscoveryDeck(activeBlend);
      setDeck(res.deck || []);
      if (res.stats) setStats(res.stats);
    } catch {
      setDeck([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeck();
  }, [activeBlend, user?.id]);

  const current = deck[0];

  const handleAction = async (action) => {
    if (!current) return;
    if (!requireAuthAction('Sign in to train your taste deck')) return;

    setLastDir(action === 'skip' ? -1 : 1);
    try {
      await api.sendDiscoveryFeedback(current.id, action);
      setDeck((prev) => prev.slice(1));
      setStats((prev) => ({
        ...prev,
        loved: prev.loved + (action === 'love' ? 1 : 0),
        skipped: prev.skipped + (action === 'skip' ? 1 : 0),
        moreLikeThis: prev.moreLikeThis + (action === 'more_like_this' ? 1 : 0),
      }));
      if (action === 'love') showToast('Loved & saved to favorites');
      else if (action === 'more_like_this') showToast('Boosting similar aesthetics');
    } catch (err) {
      showToast(err.message || 'Could not record feedback', 'info');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="text-center">
        <span className="chip-soft">
          <GalleryHorizontalEnd className="h-3.5 w-3.5 text-violet-600" />
          Taste Trainer
        </span>
        <h1 className="mt-2 text-3xl font-bold text-vybly-ink sm:text-4xl">Swipe Discovery</h1>
        <p className="mt-1 text-sm text-vybly-muted">
          Teach VYBLY what gives you butterflies — every reaction tunes future matches.
        </p>
      </div>

      {/* Mini stats */}
      <div className="mx-auto mt-6 flex max-w-lg flex-wrap items-center justify-center gap-3">
        <span className="chip-soft">
          <Heart className="h-3.5 w-3.5 text-pink-500 fill-pink-500" />
          {stats.loved} loved
        </span>
        <span className="chip-soft">
          <Zap className="h-3.5 w-3.5 text-violet-600" />
          {stats.moreLikeThis} boosted
        </span>
        <span className="chip-soft">
          <SkipForward className="h-3.5 w-3.5 text-vybly-muted" />
          {stats.skipped} skipped
        </span>
      </div>

      {/* Deck */}
      <div className="relative mx-auto mt-8 flex h-[470px] max-w-sm items-center justify-center">
        {loading ? (
          <div className="h-full w-full animate-pulse rounded-4xl bg-white/60 border border-white" />
        ) : !current ? (
          <div className="rounded-4xl glass-panel p-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-violet-500" />
            <h3 className="mt-3 text-xl font-bold text-vybly-ink">You&apos;ve explored the deck!</h3>
            <p className="mt-1 text-sm text-vybly-muted">
              Refresh to revisit your top matches or change your vibe blend.
            </p>
            <button onClick={loadDeck} className="btn-primary mt-5">
              <RefreshCw className="h-4 w-4" /> Reload Deck
            </button>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0, x: 0, rotate: 0 }}
              exit={{
                opacity: 0,
                x: lastDir < 0 ? -240 : 240,
                rotate: lastDir < 0 ? -12 : 12,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className="absolute inset-0 flex flex-col overflow-hidden rounded-4xl glass-panel bg-white/90 shadow-glow"
            >
              <div className="relative h-72 overflow-hidden bg-violet-50">
                <img
                  src={current.image_url}
                  alt={current.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-vybly-ink shadow-sm">
                  <Waves className="h-3.5 w-3.5 text-violet-600" />
                  {current.matchScore}% vibe match
                </div>
                <div className="absolute bottom-3 left-4 flex gap-1.5">
                  {(current.palette || []).slice(0, 3).map((hex) => (
                    <span
                      key={hex}
                      className="h-5 w-5 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-vybly-muted">
                      {current.category_name} · {current.brand}
                    </div>
                    <h2 className="mt-0.5 text-xl font-bold text-vybly-ink">{current.name}</h2>
                  </div>
                  <div className="text-xl font-extrabold text-vybly-ink">
                    {formatPrice(current.price)}
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-vybly-muted">{current.description}</p>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <span className="text-xs font-semibold text-violet-600">
                    {current.reasons?.[0] || 'Curated for your mood'}
                  </span>
                  <button
                    onClick={() => addToCart(current.id, 1)}
                    className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700 hover:bg-violet-100"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Controls */}
      {current && (
        <div className="mt-7 flex items-center justify-center gap-4">
          <button
            onClick={() => handleAction('skip')}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white bg-white/90 text-vybly-muted shadow-card transition hover:scale-105 hover:text-rose-500 active:scale-95"
            aria-label="Skip"
            title="Skip"
          >
            <X className="h-6 w-6" />
          </button>

          <button
            onClick={() => handleAction('more_like_this')}
            className="flex h-12 items-center gap-2 rounded-full border border-violet-200 bg-gradient-to-r from-violet-100 to-sky-100 px-5 text-sm font-bold text-vybly-ink shadow-card transition hover:scale-105 active:scale-95"
            title="More like this"
          >
            <Zap className="h-4 w-4 text-violet-600" />
            More like this
          </button>

          <button
            onClick={() => handleAction('love')}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-pink-500 to-rose-400 text-white shadow-lg transition hover:scale-105 active:scale-95"
            aria-label="Love"
            title="Love & Save"
          >
            <Heart className="h-6 w-6 fill-current" />
          </button>
        </div>
      )}

      {stats.topAesthetics?.length > 0 && (
        <div className="mx-auto mt-10 max-w-md rounded-3xl glass-panel p-4 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
            Learned Taste Profile
          </p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-2">
            {stats.topAesthetics.map((a) => (
              <span key={a.slug} className="chip-soft capitalize">
                {a.slug.replace('-', ' ')} · {a.score}%
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
