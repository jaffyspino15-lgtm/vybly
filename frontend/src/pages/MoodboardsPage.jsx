import React, { useEffect, useRef, useState } from 'react';
import { Palette, Plus, Save, SwatchBook, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { extractPaletteFromImageFile } from '../lib/color.js';
import ProductCard from '../components/ProductCard.jsx';

export default function MoodboardsPage() {
  const { moodboardGallery, user, requireAuthAction, showToast, activeBlend } = useApp();
  const [selectedCards, setSelectedCards] = useState([]);
  const [palette, setPalette] = useState(['#E9D5FF', '#FED7AA', '#A7F3D0', '#FBCFE8']);
  const [title, setTitle] = useState('My Inspiration Board');
  const [description, setDescription] = useState('');
  const [storagePaths, setStoragePaths] = useState([]);
  const [matchedProducts, setMatchedProducts] = useState([]);
  const [savedBoards, setSavedBoards] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (moodboardGallery.length && selectedCards.length === 0) {
      const initial = moodboardGallery.slice(0, 2);
      setSelectedCards(initial);
      const colors = [...new Set(initial.flatMap((c) => c.palette || []))].slice(0, 6);
      if (colors.length) setPalette(colors);
    }
  }, [moodboardGallery]);

  useEffect(() => {
    if (!user) {
      setSavedBoards([]);
      return;
    }
    api
      .getMoodboards()
      .then((res) => setSavedBoards(res.moodboards || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    let alive = true;
    api
      .matchMoodboard({ palette, blend: activeBlend })
      .then((res) => {
        if (alive) setMatchedProducts(res.products || []);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [palette, activeBlend]);

  const toggleGalleryCard = (card) => {
    const exists = selectedCards.find((c) => c.id === card.id);
    const nextCards = exists
      ? selectedCards.filter((c) => c.id !== card.id)
      : [...selectedCards, card];
    setSelectedCards(nextCards);
    if (nextCards.length) {
      const merged = [...new Set(nextCards.flatMap((c) => c.palette || []))].slice(0, 6);
      setPalette(merged);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!requireAuthAction('Sign in to upload moodboard photos')) return;
    setUploading(true);
    try {
      const [extracted, uploaded] = await Promise.all([
        extractPaletteFromImageFile(file, 4),
        api.uploadMoodboardImage(file),
      ]);
      const newCard = {
        id: `upload_${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, '').slice(0, 32),
        image_url: uploaded.image_url,
        palette: extracted,
        mood: 'Uploaded Photo',
      };
      setSelectedCards((prev) => [newCard, ...prev]);
      setPalette((prev) => [...new Set([...extracted, ...prev])].slice(0, 6));
      setStoragePaths((prev) => [...prev, uploaded.storage_path]);
      showToast('Photo uploaded & palette extracted');
    } catch (err) {
      showToast(err.message || 'Upload failed', 'info');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const addCustomColor = (hex) => {
    if (!hex) return;
    const upper = hex.toUpperCase();
    if (!palette.includes(upper)) {
      setPalette((prev) => [...prev.slice(-5), upper]);
    }
  };

  const removeColor = (hex) => {
    if (palette.length <= 1) return;
    setPalette((prev) => prev.filter((c) => c !== hex));
  };

  const handleSaveBoard = async () => {
    if (!requireAuthAction('Sign in to save moodboards')) return;
    setSaving(true);
    try {
      const { moodboard } = await api.createMoodboard({
        title: title.trim() || 'Untitled Moodboard',
        description,
        cards: selectedCards,
        palette,
        storage_paths: storagePaths,
      });
      setSavedBoards((prev) => [moodboard, ...prev]);
      showToast(`Saved moodboard "${moodboard.title}"`);
    } catch (err) {
      showToast(err.message || 'Could not save moodboard', 'info');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBoard = async (id) => {
    try {
      await api.deleteMoodboard(id);
      setSavedBoards((prev) => prev.filter((m) => m.id !== id));
      showToast('Moodboard removed', 'info');
    } catch {
      // ignore
    }
  };

  const loadBoard = (board) => {
    setTitle(board.title);
    setDescription(board.description || '');
    setSelectedCards(board.cards || []);
    if (board.palette?.length) setPalette(board.palette);
    showToast(`Loaded "${board.title}"`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip-soft">
            <Palette className="h-3.5 w-3.5 text-pink-500" />
            Color &amp; Texture Matching
          </span>
          <h1 className="mt-2 text-3xl font-bold text-vybly-ink sm:text-4xl">
            Moodboard Studio
          </h1>
          <p className="mt-1 text-sm text-vybly-muted">
            Pick curated inspiration cards or upload your own photo to match products by color harmony.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="btn-secondary"
          >
            <Upload className="h-4 w-4 text-violet-600" />
            {uploading ? 'Extracting...' : 'Upload Photo'}
          </button>
          <button onClick={handleSaveBoard} disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Board'}
          </button>
        </div>
      </div>

      {/* Board Composer + Palette */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl glass-panel p-5 space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Board title"
              className="input-soft font-semibold"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the occasion, fabric, or vibe..."
              className="input-soft resize-none"
            />

            {/* Extracted Palette */}
            <div className="pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
                  Active Palette ({palette.length})
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-violet-700 hover:underline">
                  <Plus className="h-3.5 w-3.5" /> Add color
                  <input
                    type="color"
                    className="sr-only"
                    onChange={(e) => addCustomColor(e.target.value)}
                  />
                </label>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {palette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => removeColor(hex)}
                    title="Click to remove swatch"
                    className="group flex items-center gap-2 rounded-full bg-white/85 px-2.5 py-1 border border-white shadow-sm hover:border-rose-200 transition"
                  >
                    <span
                      className="h-5 w-5 rounded-full border border-black/5"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-[11px] font-bold text-vybly-ink">{hex}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Saved boards */}
          {savedBoards.length > 0 && (
            <div className="rounded-3xl glass-panel p-5">
              <h3 className="text-sm font-bold text-vybly-ink">Your saved moodboards</h3>
              <div className="mt-3 space-y-2.5">
                {savedBoards.map((board) => (
                  <div
                    key={board.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-white/75 p-2.5 border border-white"
                  >
                    <button
                      onClick={() => loadBoard(board)}
                      className="flex flex-1 items-center gap-3 text-left min-w-0"
                    >
                      <div className="flex -space-x-1.5">
                        {(board.palette || []).slice(0, 3).map((hex) => (
                          <span
                            key={hex}
                            className="h-6 w-6 rounded-full border-2 border-white"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-vybly-ink">
                          {board.title}
                        </div>
                        <div className="text-[10px] text-vybly-muted">
                          {(board.cards || []).length} cards
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => handleDeleteBoard(board.id)}
                      className="rounded-full p-1.5 text-vybly-muted hover:bg-rose-50 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Inspiration Gallery */}
        <div className="rounded-3xl glass-panel p-5 lg:col-span-7">
          <h3 className="text-sm font-bold text-vybly-ink">
            Tap cards to compose your board ({selectedCards.length} selected)
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {moodboardGallery.map((card) => {
              const picked = selectedCards.some((c) => c.id === card.id);
              return (
                <button
                  key={card.id}
                  onClick={() => toggleGalleryCard(card)}
                  className={`group relative overflow-hidden rounded-2xl border-2 text-left transition ${
                    picked
                      ? 'border-violet-600 shadow-glow scale-[1.01]'
                      : 'border-white/70 hover:border-violet-200'
                  }`}
                >
                  <div className="aspect-square overflow-hidden bg-violet-50">
                    <img
                      src={card.image_url}
                      alt={card.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=600&q=80';
                      }}
                    />
                  </div>
                  <div className="bg-white/90 p-2">
                    <div className="truncate text-[11px] font-bold text-vybly-ink">{card.title}</div>
                    <div className="mt-1 flex gap-1">
                      {(card.palette || []).slice(0, 4).map((hex) => (
                        <span
                          key={hex}
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Matched Products */}
      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-vybly-ink">
          <SwatchBook className="h-5 w-5 text-pink-500" />
          Products harmonizing with your palette
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {matchedProducts.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
