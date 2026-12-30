import React, { useEffect, useRef, useState } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { extractPaletteFromImageFile } from '../lib/color.js';
import ProductCard from '../components/ProductCard.jsx';

export default function MoodboardsPage() {
  const { moodboardGallery, user, requireAuthAction, showToast, activeBlend } = useApp();
  const [selectedCards, setSelectedCards] = useState([]);
  const [palette, setPalette] = useState(['#F2E8DC', '#E8CDD0', '#1E1A1D', '#D4AF63']);
  const [title, setTitle] = useState('Seasonal Moodboard');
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
    if (!requireAuthAction('Sign in to upload inspiration photos')) return;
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
      showToast(`Saved "${moodboard.title}"`);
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
      showToast('Moodboard deleted', 'info');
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
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-vybly-border pb-6">
        <div>
          <p className="editorial-kicker">Color &amp; Texture</p>
          <h1 className="mt-2 font-display text-4xl font-normal text-vybly-ink sm:text-5xl">
            Moodboards
          </h1>
          <p className="mt-2 text-[13px] text-vybly-muted">
            Select editorial references or upload your own photo to match garments by palette harmony.
          </p>
        </div>

        <div className="flex items-center gap-3">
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
            <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
            {uploading ? 'Extracting...' : 'Upload Photo'}
          </button>
          <button onClick={handleSaveBoard} disabled={saving} className="btn-primary">
            <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
            {saving ? 'Saving...' : 'Save Board'}
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="border border-vybly-border bg-vybly-cream p-6 space-y-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Board title"
              className="input-soft font-display text-xl"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes on fabrics, occasion, or silhouette..."
              className="input-soft resize-none"
            />

            <div className="border-t border-vybly-border pt-4">
              <div className="flex items-center justify-between">
                <span className="editorial-kicker">Active Palette ({palette.length})</span>
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] uppercase tracking-[0.1em] text-vybly-plum hover:underline">
                  <Plus className="h-3.5 w-3.5" /> Add color
                  <input
                    type="color"
                    className="sr-only"
                    onChange={(e) => addCustomColor(e.target.value)}
                  />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {palette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => removeColor(hex)}
                    title="Remove swatch"
                    className="flex items-center gap-2 border border-vybly-border bg-vybly-ivory px-2.5 py-1.5 hover:border-vybly-plum transition-colors"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-[11px] uppercase tracking-[0.04em] text-vybly-charcoal">
                      {hex}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {savedBoards.length > 0 && (
            <div className="border border-vybly-border bg-vybly-cream p-6">
              <h3 className="editorial-kicker">Saved Boards</h3>
              <div className="mt-4 space-y-2.5">
                {savedBoards.map((board) => (
                  <div
                    key={board.id}
                    className="flex items-center justify-between gap-2 border border-vybly-border bg-vybly-ivory p-2.5"
                  >
                    <button
                      onClick={() => loadBoard(board)}
                      className="flex flex-1 items-center gap-3 text-left min-w-0"
                    >
                      <div className="flex -space-x-1">
                        {(board.palette || []).slice(0, 3).map((hex) => (
                          <span
                            key={hex}
                            className="h-5 w-5 rounded-full border border-vybly-ivory"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-medium text-vybly-ink">
                          {board.title}
                        </div>
                        <div className="text-[10px] text-vybly-subtle">
                          {(board.cards || []).length} references
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => handleDeleteBoard(board.id)}
                      className="p-1.5 text-vybly-subtle hover:text-rose-600"
                      aria-label="Delete board"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border border-vybly-border bg-vybly-cream p-6 lg:col-span-7">
          <h3 className="editorial-kicker">
            Editorial References ({selectedCards.length} selected)
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {moodboardGallery.map((card) => {
              const picked = selectedCards.some((c) => c.id === card.id);
              return (
                <button
                  key={card.id}
                  onClick={() => toggleGalleryCard(card)}
                  className={`group overflow-hidden border text-left transition-colors ${
                    picked ? 'border-vybly-ink ring-1 ring-vybly-ink' : 'border-vybly-border hover:border-vybly-plum'
                  }`}
                >
                  <div className="aspect-[3/4] overflow-hidden bg-vybly-blush/40">
                    <img
                      src={card.image_url}
                      alt={card.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      onError={(e) => {
                        e.currentTarget.src = '/images/catalog/champagne-slip-dress.jpg';
                      }}
                    />
                  </div>
                  <div className="bg-vybly-ivory p-2.5">
                    <div className="truncate text-[11px] font-medium text-vybly-ink">{card.title}</div>
                    <div className="mt-1.5 flex gap-1">
                      {(card.palette || []).slice(0, 4).map((hex) => (
                        <span
                          key={hex}
                          className="h-2.5 w-2.5 rounded-full border border-vybly-border/60"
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

      <section className="mt-16 border-t border-vybly-border pt-12">
        <p className="editorial-kicker">Palette Matches</p>
        <h2 className="mt-2 font-display text-3xl text-vybly-ink">
          Pieces aligned with your colors
        </h2>
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {matchedProducts.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
