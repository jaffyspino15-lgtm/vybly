import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookmarkPlus, Check, ShoppingBag, Trash2, Wand2, Waves } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { blendGradient, normalizeBlendClient } from '../lib/color.js';
import ProductCard from '../components/ProductCard.jsx';
import AestheticIcon from '../components/AestheticIcon.jsx';

export default function VibeMixerPage() {
  const {
    aesthetics,
    activeBlend,
    setActiveBlend,
    user,
    requireAuthAction,
    showToast,
  } = useApp();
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
        showToast('Keep at least one aesthetic in your mix', 'info');
        return;
      }
      setDraft(normalizeBlendClient(draft.filter((b) => b.slug !== slug)));
      return;
    }
    if (draft.length >= 3) {
      showToast('Pick up to 3 aesthetics for the cleanest blend', 'info');
      return;
    }
    const next = [...draft, { slug, percentage: Math.round(100 / (draft.length + 1)) }];
    setDraft(normalizeBlendClient(next));
  };

  const updatePercent = (slug, value) => {
    const nextRaw = draft.map((b) => (b.slug === slug ? { ...b, percentage: Number(value) } : b));
    setDraft(nextRaw);
  };

  const applyDraft = async () => {
    const normalized = normalizeBlendClient(draft);
    setDraft(normalized);
    await setActiveBlend(normalized);
    showToast('Active vibe blend updated');
  };

  const handleSaveBlend = async (e) => {
    e.preventDefault();
    if (!requireAuthAction('Sign in to save custom vibe blends')) return;
    setSaving(true);
    try {
      const normalized = normalizeBlendClient(draft);
      const { blend } = await api.createVibeBlend({
        name: blendName.trim() || 'My Custom Vibe',
        blend: normalized,
      });
      setSavedBlends((prev) => [blend, ...prev]);
      setBlendName('');
      await setActiveBlend(normalized);
      showToast(`Saved "${blend.name}"`);
    } catch (err) {
      showToast(err.message || 'Could not save vibe blend', 'info');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBlend = async (id) => {
    try {
      await api.deleteVibeBlend(id);
      setSavedBlends((prev) => prev.filter((b) => b.id !== id));
      showToast('Deleted vibe blend', 'info');
    } catch {
      // ignore
    }
  };

  const normalizedDraft = normalizeBlendClient(draft);
  const liveGradient = blendGradient(normalizedDraft, aesthetics);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Mixer Controls */}
        <div className="space-y-6 lg:col-span-5">
          <div>
            <span className="chip-soft">
              <Wand2 className="h-3.5 w-3.5 text-violet-600" />
              Interactive Formula
            </span>
            <h1 className="mt-2 text-3xl font-bold text-vybly-ink sm:text-4xl">Vibe Mixer</h1>
            <p className="mt-1 text-sm text-vybly-muted">
              Combine up to three aesthetics to sculpt your signature mood.
            </p>
          </div>

          {/* Live orb preview */}
          <div className="rounded-4xl glass-panel p-5">
            <div
              className="relative h-32 w-full overflow-hidden rounded-3xl shadow-inner flex items-end p-4"
              style={{ background: liveGradient }}
            >
              <div className="flex flex-wrap gap-1.5">
                {normalizedDraft.map((item) => (
                  <span
                    key={item.slug}
                    className="rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold capitalize text-vybly-ink shadow-sm backdrop-blur-md"
                  >
                    {item.slug.replace('-', ' ')} {item.percentage}%
                  </span>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div className="mt-5 space-y-4">
              {draft.map((item) => {
                const aes = aesthetics.find((a) => a.slug === item.slug);
                const normPct =
                  normalizedDraft.find((n) => n.slug === item.slug)?.percentage ?? item.percentage;
                return (
                  <div key={item.slug}>
                    <div className="flex items-center justify-between text-sm font-bold text-vybly-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <AestheticIcon slug={aes?.slug || item.slug} className="h-4 w-4 text-violet-600" />
                        {aes?.name || item.slug}
                      </span>
                      <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs text-violet-700">
                        {normPct}%
                      </span>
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

            <div className="mt-5 flex flex-wrap gap-2">
              <button onClick={applyDraft} className="btn-primary flex-1">
                <Check className="h-4 w-4" />
                Apply Live Vibe
              </button>
              <button
                onClick={async () => {
                  await applyDraft();
                  navigate('/cart');
                }}
                className="btn-secondary"
              >
                <ShoppingBag className="h-4 w-4 text-violet-600" />
                Build Cart
              </button>
            </div>
          </div>

          {/* Aesthetic Selector Grid */}
          <div className="rounded-3xl glass-panel p-5">
            <h3 className="text-sm font-bold text-vybly-ink">Choose up to 3 aesthetics</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {aesthetics.map((aes) => {
                const active = draft.some((b) => b.slug === aes.slug);
                return (
                  <button
                    key={aes.slug}
                    onClick={() => toggleAesthetic(aes.slug)}
                    className={`flex items-center gap-2 rounded-2xl border p-2.5 text-left transition ${
                      active
                        ? 'border-vybly-ink bg-vybly-ink text-white shadow-sm'
                        : 'border-white bg-white/75 text-vybly-ink hover:bg-white'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-vybly-ink"
                      style={{ background: aes.gradient_css }}
                    >
                      <AestheticIcon slug={aes.slug} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{aes.name}</div>
                      <div
                        className={`truncate text-[10px] ${
                          active ? 'text-white/75' : 'text-vybly-muted'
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

          {/* Save Preset */}
          <form onSubmit={handleSaveBlend} className="rounded-3xl glass-panel p-5">
            <h3 className="text-sm font-bold text-vybly-ink">Save this formula</h3>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={blendName}
                onChange={(e) => setBlendName(e.target.value)}
                placeholder="e.g. Rainy Synth Study"
                className="input-soft"
              />
              <button type="submit" disabled={saving} className="btn-primary shrink-0">
                <BookmarkPlus className="h-4 w-4" />
                Save
              </button>
            </div>

            {savedBlends.length > 0 && (
              <div className="mt-4 space-y-2">
                {savedBlends.map((vb) => (
                  <div
                    key={vb.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-white/75 p-2.5 border border-white"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(vb.blend);
                        setActiveBlend(vb.blend);
                        showToast(`Loaded "${vb.name}"`);
                      }}
                      className="flex flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className="h-8 w-8 shrink-0 rounded-xl shadow-sm"
                        style={{ background: vb.accent_gradient }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-vybly-ink">{vb.name}</div>
                        <div className="truncate text-[10px] text-vybly-muted capitalize">
                          {(vb.blend || []).map((b) => `${b.slug.replace('-', ' ')} ${b.percentage}%`).join(' · ')}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlend(vb.id)}
                      className="rounded-full p-1.5 text-vybly-muted hover:bg-rose-50 hover:text-rose-500"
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

        {/* Live Matched Results */}
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-bold text-vybly-ink">
                <Waves className="h-5 w-5 text-violet-600" />
                Live matched products
              </h2>
              <p className="text-sm text-vybly-muted">
                Re-scores instantly as you drag your vibe sliders.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {matches.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
