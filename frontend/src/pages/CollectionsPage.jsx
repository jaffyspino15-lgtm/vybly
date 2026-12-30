import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';

export default function CollectionsPage() {
  const { user, aesthetics, requireAuthAction, showToast } = useApp();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedVibes, setSelectedVibes] = useState(['cozy']);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.listCollections();
      setCollections(res.collections || []);
    } catch {
      setCollections([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const handleToggleSave = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!requireAuthAction('Sign in to bookmark collections')) return;
    try {
      const { isSaved } = await api.toggleSaveCollection(id);
      setCollections((prev) => prev.map((c) => (c.id === id ? { ...c, isSaved } : c)));
      showToast(isSaved ? 'Edit bookmarked' : 'Bookmark removed', 'info');
    } catch (err) {
      showToast(err.message || 'Could not update bookmark', 'info');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!requireAuthAction('Sign in to create personal collections')) return;
    try {
      const { collection } = await api.createCollection({
        title: title.trim() || 'My Capsule Edit',
        subtitle: subtitle.trim() || 'Personal curation',
        description,
        aesthetic_slugs: selectedVibes,
        product_ids: [],
      });
      setCollections((prev) => [...prev, collection]);
      setCreating(false);
      setTitle('');
      setSubtitle('');
      setDescription('');
      showToast(`Created "${collection.title}"`);
    } catch (err) {
      showToast(err.message || 'Could not create collection', 'info');
    }
  };

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await api.deleteCollection(id);
      setCollections((prev) => prev.filter((c) => c.id !== id));
      showToast('Edit deleted', 'info');
    } catch {
      // ignore
    }
  };

  const toggleVibe = (slug) => {
    setSelectedVibes((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev.slice(-2), slug]
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-vybly-border pb-6">
        <div>
          <p className="editorial-kicker">Seasonal &amp; Personal</p>
          <h1 className="mt-2 font-display text-4xl font-normal text-vybly-ink sm:text-5xl">
            Curated Edits
          </h1>
          <p className="mt-2 text-[13px] text-vybly-muted">
            Head-to-toe outfit stories or build your own capsule wardrobe.
          </p>
        </div>
        <button
          onClick={() => {
            if (requireAuthAction('Sign in to create a collection')) setCreating(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} /> New Edit
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="mt-8 border border-vybly-border bg-vybly-cream p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-vybly-border pb-3">
            <h3 className="font-display text-2xl font-normal text-vybly-ink">Create personal edit</h3>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="p-1 text-vybly-muted hover:text-vybly-ink"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Title (e.g. Weekend in Paris)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-soft"
              required
            />
            <input
              type="text"
              placeholder="Short subtitle"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="input-soft"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Describe the mood or occasion..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-soft resize-none"
          />
          <div className="flex flex-wrap gap-2">
            {aesthetics.map((aes) => (
              <button
                key={aes.slug}
                type="button"
                onClick={() => toggleVibe(aes.slug)}
                className={`border px-3 py-1 text-[11px] uppercase tracking-[0.08em] transition-colors ${
                  selectedVibes.includes(aes.slug)
                    ? 'border-vybly-ink bg-vybly-ink text-vybly-ivory'
                    : 'border-vybly-border text-vybly-charcoal hover:border-vybly-plum'
                }`}
              >
                {aes.name}
              </button>
            ))}
          </div>
          <button type="submit" className="btn-primary">
            <Check className="h-3.5 w-3.5" /> Save Edit
          </button>
        </form>
      )}

      {loading ? (
        <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[4/5] animate-pulse bg-vybly-blush/50" />
              <div className="h-6 w-2/3 animate-pulse bg-vybly-border/60" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => (
            <Link
              key={col.id}
              to={`/collections/${col.slug}`}
              className="group flex flex-col"
            >
              <div className="relative aspect-[4/5] overflow-hidden border border-vybly-border bg-vybly-blush/40">
                <img
                  src={col.cover_image}
                  alt={col.title}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  onError={(e) => {
                    if (col.fallback_image) e.currentTarget.src = col.fallback_image;
                  }}
                />
                <span className="absolute left-3 top-3 bg-vybly-ivory/92 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-vybly-ink">
                  {col.is_curated ? 'Editorial' : 'Personal'}
                </span>
                <div className="absolute right-3 top-3 flex gap-1.5">
                  <button
                    onClick={(e) => handleToggleSave(e, col.id)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                      col.isSaved
                        ? 'bg-vybly-plum text-vybly-ivory'
                        : 'bg-vybly-ivory/85 text-vybly-ink hover:bg-vybly-ivory'
                    }`}
                    aria-label="Bookmark collection"
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${col.isSaved ? 'fill-current' : ''}`} strokeWidth={1.6} />
                  </button>
                  {col.isOwner && (
                    <button
                      onClick={(e) => handleDelete(e, col.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-vybly-ivory/85 text-rose-600 hover:bg-rose-50"
                      aria-label="Delete collection"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-1 flex-col">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-normal text-vybly-ink group-hover:text-vybly-plum transition-colors">
                    {col.title}
                  </h2>
                  <span className="shrink-0 text-[11px] uppercase tracking-[0.1em] text-vybly-subtle">
                    {col.productCount} pcs
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-vybly-muted">{col.subtitle}</p>
                <div className="mt-auto flex items-center justify-between pt-3 border-t border-vybly-border/70">
                  <div className="flex items-center gap-1.5">
                    {(col.palette || []).slice(0, 4).map((hex) => (
                      <span
                        key={hex}
                        className="h-3 w-3 rounded-full border border-vybly-border"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span className="text-[12px] text-vybly-charcoal">
                    Full edit {formatPrice(col.totalPrice)}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
