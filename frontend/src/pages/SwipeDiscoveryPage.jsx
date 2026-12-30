import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Heart, RefreshCw, ShoppingBag, SkipForward, X } from 'lucide-react';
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
    if (!requireAuthAction('Sign in to train your taste profile')) return;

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
      if (action === 'love') showToast('Saved to favorites');
      else if (action === 'more_like_this') showToast('Boosting similar aesthetics');
    } catch (err) {
      showToast(err.message || 'Could not record preference', 'info');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:px-8">
      <div className="text-center">
        <p className="editorial-kicker">Taste Curation</p>
        <h1 className="mt-2 font-display text-4xl font-normal text-vybly-ink sm:text-5xl">
          Style Discovery
        </h1>
        <p className="mt-2 text-[13px] text-vybly-muted">
          Shape your recommendations — save pieces that resonate, pass on the rest.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-[11px] uppercase tracking-[0.14em] text-vybly-muted">
        <span className="inline-flex items-center gap-1.5">
          <Heart className="h-3.5 w-3.5 text-vybly-plum" /> {stats.loved} saved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-vybly-ink" /> {stats.moreLikeThis} boosted
        </span>
        <span className="inline-flex items-center gap-1.5">
          <SkipForward className="h-3.5 w-3.5 text-vybly-subtle" /> {stats.skipped} passed
        </span>
      </div>

      <div className="relative mx-auto mt-8 flex h-[540px] max-w-sm items-center justify-center">
        {loading ? (
          <div className="h-full w-full animate-pulse border border-vybly-border bg-vybly-blush/50" />
        ) : !current ? (
          <div className="w-full border border-vybly-border bg-vybly-cream p-12 text-center">
            <h3 className="font-display text-2xl text-vybly-ink">End of the edit</h3>
            <p className="mt-2 text-[13px] text-vybly-muted">
              Reload to revisit pieces or adjust your mood blend.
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
              transition={{ duration: 0.28 }}
              className="absolute inset-0 flex flex-col overflow-hidden border border-vybly-border bg-vybly-cream shadow-card"
            >
              <div className="relative h-[360px] overflow-hidden bg-vybly-blush/40">
                <img
                  src={current.image_url}
                  alt={current.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 bg-vybly-ivory/92 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-vybly-ink">
                  {current.matchScore}% match
                </span>
                <div className="absolute bottom-3 left-3 flex gap-1.5">
                  {(current.palette || []).slice(0, 3).map((hex) => (
                    <span
                      key={hex}
                      className="h-3.5 w-3.5 rounded-full border border-vybly-ivory"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[0.14em] text-vybly-subtle">
                      {current.brand} · {current.category_name}
                    </div>
                    <h2 className="mt-1 line-clamp-1 font-display text-2xl font-normal text-vybly-ink">
                      {current.name}
                    </h2>
                  </div>
                  <div className="shrink-0 text-[15px] font-medium text-vybly-ink">
                    {formatPrice(current.price)}
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-vybly-muted">
                  {current.description}
                </p>
                <div className="mt-auto flex items-center justify-between pt-3 border-t border-vybly-border">
                  <span className="text-[11px] text-vybly-plum">
                    {current.reasons?.[0] || 'Matched to your mood'}
                  </span>
                  <button
                    onClick={() => addToCart(current.id, 1)}
                    className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-vybly-ink hover:text-vybly-plum"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} /> Add
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {current && (
        <div className="mt-8 flex items-center justify-center gap-5">
          <button
            onClick={() => handleAction('skip')}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-vybly-border bg-vybly-cream text-vybly-muted transition-colors hover:border-vybly-ink hover:text-vybly-ink"
            aria-label="Pass"
            title="Pass"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>

          <button
            onClick={() => handleAction('more_like_this')}
            className="btn-secondary px-6 py-2.5"
          >
            More like this
          </button>

          <button
            onClick={() => handleAction('love')}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-vybly-plum text-vybly-ivory transition-colors hover:bg-vybly-ink"
            aria-label="Save to favorites"
            title="Save to favorites"
          >
            <Heart className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {stats.topAesthetics?.length > 0 && (
        <div className="mx-auto mt-12 max-w-md border-t border-vybly-border pt-6 text-center">
          <p className="editorial-kicker">Learned Taste Profile</p>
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
