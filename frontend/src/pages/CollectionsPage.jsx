import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Layers, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';
import AestheticIcon from '../components/AestheticIcon.jsx';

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
      showToast(isSaved ? 'Collection bookmarked' : 'Removed bookmark', 'info');
    } catch (err) {
      showToast(err.message || 'Could not update bookmark', 'info');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!requireAuthAction('Sign in to create personal collections')) return;
    try {
      const { collection } = await api.createCollection({
        title: title.trim() || 'My Aesthetic Set',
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
      showToast('Collection deleted', 'info');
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip-soft">
            <Layers className="h-3.5 w-3.5 text-violet-600" />
            Editorial &amp; Personal
          </span>
          <h1 className="mt-2 text-3xl font-bold text-vybly-ink sm:text-4xl">Collections</h1>
          <p className="mt-1 text-sm text-vybly-muted">
            Shop complete head-to-toe outfit edits or curate your own capsule wardrobe.
          </p>
        </div>
        <button
          onClick={() => {
            if (requireAuthAction('Sign in to create a collection')) setCreating(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> New Collection
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="mt-6 rounded-3xl glass-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-vybly-ink">Create personal collection</h3>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-full p-1 text-vybly-muted hover:text-vybly-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Collection title (e.g. Dreamy Balcony)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-soft"
              required
            />
            <input
              type="text"
              placeholder="Short tagline"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="input-soft"
            />
          </div>
          <textarea
            rows={2}
            placeholder="What feeling does this collection capture?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-soft resize-none"
          />
          <div className="flex flex-wrap gap-1.5">
            {aesthetics.map((aes) => (
              <button
                key={aes.slug}
                type="button"
                onClick={() => toggleVibe(aes.slug)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  selectedVibes.includes(aes.slug)
                    ? 'bg-vybly-ink text-white'
                    : 'bg-white/80 text-vybly-ink border border-violet-100'
                }`}
              >
                <AestheticIcon slug={aes.slug} className="h-3.5 w-3.5" />
                {aes.name}
              </button>
            ))}
          </div>
          <button type="submit" className="btn-primary">
            <Check className="h-4 w-4" /> Save Collection
          </button>
        </form>
      )}

      {loading ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-3xl bg-white/60 border border-white" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => (
            <Link
              key={col.id}
              to={`/collections/${col.slug}`}
              className="group glass-card relative flex flex-col overflow-hidden rounded-3xl"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-violet-50">
                <img
                  src={col.cover_image}
                  alt={col.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    if (col.fallback_image) e.currentTarget.src = col.fallback_image;
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-vybly-ink/60 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-vybly-ink">
                  {col.is_curated ? 'Curated' : 'Personal'}
                </span>
                <div className="absolute right-3 top-3 flex gap-1.5">
                  <button
                    onClick={(e) => handleToggleSave(e, col.id)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
                      col.isSaved
                        ? 'bg-violet-600 text-white'
                        : 'bg-white/85 text-vybly-ink hover:bg-white'
                    }`}
                    aria-label="Bookmark collection"
                  >
                    <Bookmark className={`h-4 w-4 ${col.isSaved ? 'fill-current' : ''}`} />
                  </button>
                  {col.isOwner && (
                    <button
                      onClick={(e) => handleDelete(e, col.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-rose-500 hover:bg-rose-50"
                      aria-label="Delete collection"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <h2 className="text-xl font-bold">{col.title}</h2>
                  <p className="text-xs text-white/85">{col.subtitle}</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <p className="line-clamp-2 text-sm text-vybly-muted">{col.description}</p>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <div className="flex items-center gap-1">
                    {(col.palette || []).slice(0, 4).map((hex) => (
                      <span
                        key={hex}
                        className="h-4 w-4 rounded-full border border-white shadow-sm"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-vybly-ink">
                    {col.productCount} items · {formatPrice(col.totalPrice)}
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
