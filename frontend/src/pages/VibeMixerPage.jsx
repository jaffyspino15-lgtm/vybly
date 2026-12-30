import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookmarkPlus, Check, ShoppingBag, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { blendGradient, normalizeBlendClient } from '../lib/color.js';
import ProductCard from '../components/ProductCard.jsx';
import AestheticIcon from '../components/AestheticIcon.jsx';

export default function VibeMixerPage() {
  const { aesthetics, activeBlend, setActiveBlend, user, requireAuthAction, showToast } = useApp();
  const navigate = useNavigate();

  const [draft, setDraft] = useState(activeBlend);
  const [blendName, setBlendName] = useState('');
  const [savedBlends, setSavedBlends] = useState([]);
  const [matches, setMatches] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(activeBlend);
  }, [activeBlend]);

  useEffect(() => {
    if (!user) {
      setSavedBlends([]);
      return;
    }
    api
      .getVibeBlends()
      .then((res) => setSavedBlends(res.blends || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    let alive = true;
    const normalized = normalizeBlendClient(draft);
    api
      .listProducts({ blend: normalized, sort: 'match' })
      .then((res) => {
        if (alive) setMatches((res.products || []).slice(0, 8));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [draft]);

  const toggleAesthetic = (slug) => {
    const exists = draft.find((b) => b.slug === slug);
    if (exists) {
      if (draft.length === 1) {
        showToast('Keep at least one aesthetic selected', 'info');
        return;
      }
      setDraft(normalizeBlendClient(draft.filter((b) => b.slug !== slug)));
      return;
    }
    if (draft.length >= 3) {
      showToast('Select up to 3 aesthetics for the cleanest blend', 'info');
      return;
    }
    const next = [...draft, { slug, percentage: Math.round(100 / (draft.length + 1)) }];
    setDraft(normalizeBlendClient(next));
  };

  const updatePercent = (slug, value) => {
    setDraft(draft.map((b) => (b.slug === slug ? { ...b, percentage: Number(value) } : b)));
  };

  const applyDraft = async () => {
    const normalized = normalizeBlendClient(draft);
    setDraft(normalized);
    await setActiveBlend(normalized);
    showToast('Active mood blend updated');
  };

  const handleSaveBlend = async (e) => {
    e.preventDefault();
    if (!requireAuthAction('Sign in to save custom blends')) return;
    setSaving(true);
    try {
      const normalized = normalizeBlendClient(draft);
      const { blend } = await api.createVibeBlend({
        name: blendName.trim() || 'Untitled Mood',
        blend: normalized,
      });
      setSavedBlends((prev) => [blend, ...prev]);
      setBlendName('');
      await setActiveBlend(normalized);
      showToast(`Saved "${blend.name}"`);
    } catch (err) {
      showToast(err.message || 'Could not save blend', 'info');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBlend = async (id) => {
    try {
      await api.deleteVibeBlend(id);
      setSavedBlends((prev) => prev.filter((b) => b.id !== id));
      showToast('Blend removed', 'info');
    } catch {
      // ignore
    }
  };

  const normalizedDraft = normalizeBlendClient(draft);
  const liveGradient = blendGradient(normalizedDraft, aesthetics);

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8">
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-6 lg:col-span-5">
          <div className="border-b border-vybly-border pb-5">
            <p className="editorial-kicker">Interactive Formula</p>
            <h1 className="mt-2 font-display text-4xl font-normal text-vybly-ink sm:text-5xl">
              Vibe Mixer
            </h1>
            <p className="mt-2 text-[13px] text-vybly-muted">
              Blend up to three moods to tune silhouettes, colors, and pairings across the store.
            </p>
          </div>

          <div className="border border-vybly-border bg-vybly-cream p-6">
            <div
              className="flex h-24 items-end border border-vybly-border p-3"
              style={{ background: liveGradient }}
            >
              <div className="flex flex-wrap gap-1.5">
                {normalizedDraft.map((item) => (
                  <span
                    key={item.slug}
                    className="bg-vybly-ivory/90 px-2.5 py-0.5 text-[11px] uppercase tracking-[0.08em] text-vybly-ink"
                  >
                    {item.slug.replace('-', ' ')} {item.percentage}%
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {draft.map((item) => {
                const aes = aesthetics.find((a) => a.slug === item.slug);
                const normPct =
                  normalizedDraft.find((n) => n.slug === item.slug)?.percentage ?? item.percentage;
                return (
                  <div key={item.slug}>
                    <div className="flex items-center justify-between text-[13px] text-vybly-ink">
                      <span className="inline-flex items-center gap-2">
                        <AestheticIcon slug={aes?.slug || item.slug} className="h-3.5 w-3.5 text-vybly-plum" />
                        {aes?.name || item.slug}
                      </span>
                      <span className="text-[12px] text-vybly-muted">{normPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={item.percentage}
                      onChange={(e) => updatePercent(item.slug, e.target.value)}
                      className="vibe-slider mt-2 w-full"
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-7 flex gap-3">
              <button onClick={applyDraft} className="btn-primary flex-1">
                <Check className="h-3.5 w-3.5" /> Apply Blend
              </button>
              <button
                onClick={async () => {
                  await applyDraft();
                  navigate('/cart');
                }}
                className="btn-secondary"
              >
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} /> Build Bag
              </button>
            </div>
          </div>

          <div className="border border-vybly-border bg-vybly-cream p-6">
            <h3 className="editorial-kicker">Select up to 3 aesthetics</h3>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {aesthetics.map((aes) => {
                const active = draft.some((b) => b.slug === aes.slug);
                return (
                  <button
                    key={aes.slug}
                    onClick={() => toggleAesthetic(aes.slug)}
                    className={`flex items-center gap-2.5 border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-vybly-ink bg-vybly-ink text-vybly-ivory'
                        : 'border-vybly-border bg-vybly-ivory text-vybly-ink hover:border-vybly-plum'
                    }`}
                  >
                    <AestheticIcon
                      slug={aes.slug}
                      className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-vybly-blush-deep' : 'text-vybly-plum'}`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium">{aes.name}</div>
                      <div
                        className={`truncate text-[10px] ${
                          active ? 'text-vybly-ivory/75' : 'text-vybly-subtle'
                        }`}
                      >
                        {aes.tagline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSaveBlend} className="border border-vybly-border bg-vybly-cream p-6">
            <h3 className="editorial-kicker">Save this formula</h3>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={blendName}
                onChange={(e) => setBlendName(e.target.value)}
                placeholder="e.g. Parisian Rain"
                className="input-soft"
              />
              <button type="submit" disabled={saving} className="btn-primary shrink-0 px-4">
                <BookmarkPlus className="h-3.5 w-3.5" /> Save
              </button>
            </div>

            {savedBlends.length > 0 && (
              <div className="mt-5 space-y-2 border-t border-vybly-border pt-4">
                {savedBlends.map((vb) => (
                  <div
                    key={vb.id}
                    className="flex items-center justify-between gap-2 border border-vybly-border bg-vybly-ivory p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(vb.blend);
                        setActiveBlend(vb.blend);
                        showToast(`Loaded "${vb.name}"`);
                      }}
                      className="flex flex-1 items-center gap-3 text-left min-w-0"
                    >
                      <span
                        className="h-7 w-7 shrink-0 border border-vybly-border"
                        style={{ background: vb.accent_gradient }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-medium text-vybly-ink">{vb.name}</div>
                        <div className="truncate text-[10px] text-vybly-muted capitalize">
                          {(vb.blend || []).map((b) => `${b.slug.replace('-', ' ')} ${b.percentage}%`).join(' · ')}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlend(vb.id)}
                      className="p-1.5 text-vybly-subtle hover:text-rose-600"
                      aria-label="Delete saved blend"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>

        {/* Live Matches */}
        <div className="lg:col-span-7">
          <div className="border-b border-vybly-border pb-4">
            <p className="editorial-kicker">Instant Preview</p>
            <h2 className="mt-1 font-display text-3xl text-vybly-ink">Matching Pieces</h2>
          </div>

          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2">
            {matches.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
