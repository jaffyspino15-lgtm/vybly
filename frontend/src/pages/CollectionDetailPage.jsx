import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';
import ProductCard from '../components/ProductCard.jsx';

export default function CollectionDetailPage() {
  const { slug } = useParams();
  const { user, addToCart, requireAuthAction, showToast } = useApp();
  const [collection, setCollection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingAll, setAddingAll] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .getCollection(slug)
      .then((res) => {
        if (alive) setCollection(res.collection);
      })
      .catch(() => {
        if (alive) setCollection(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [slug, user?.id]);

  const handleSave = async () => {
    if (!collection || !requireAuthAction('Sign in to bookmark this collection')) return;
    const { isSaved } = await api.toggleSaveCollection(collection.id);
    setCollection((prev) => ({ ...prev, isSaved }));
    showToast(isSaved ? 'Edit bookmarked' : 'Bookmark removed', 'info');
  };

  const handleAddBundle = async () => {
    if (!collection?.products?.length) return;
    if (!requireAuthAction('Sign in to add this full edit to your bag')) return;
    setAddingAll(true);
    try {
      for (const product of collection.products) {
        await addToCart(product.id, 1);
      }
      showToast(`Added all ${collection.products.length} pieces from ${collection.title}`);
    } finally {
      setAddingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="h-96 animate-pulse bg-vybly-blush/50" />
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h2 className="font-display text-3xl text-vybly-ink">Edit not found</h2>
        <Link to="/collections" className="btn-primary mt-6">
          Back to edits
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 sm:px-8">
      <Link
        to="/collections"
        className="mb-8 inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.12em] text-vybly-muted hover:text-vybly-ink transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} /> All edits
      </Link>

      <div className="grid gap-10 border border-vybly-border bg-vybly-cream md:grid-cols-12">
        <div className="aspect-[4/5] md:aspect-auto md:col-span-5 overflow-hidden bg-vybly-blush/40">
          <img
            src={collection.cover_image}
            alt={collection.title}
            className="h-full w-full object-cover"
            onError={(e) => {
              if (collection.fallback_image) e.currentTarget.src = collection.fallback_image;
            }}
          />
        </div>
        <div className="flex flex-col justify-center p-8 sm:p-12 md:col-span-7">
          <div className="flex flex-wrap gap-2">
            {(collection.aesthetic_slugs || []).map((s) => (
              <span key={s} className="chip-soft">
                {s.replace('-', ' ')}
              </span>
            ))}
          </div>
          <h1 className="mt-4 font-display text-4xl font-normal text-vybly-ink sm:text-5xl">
            {collection.title}
          </h1>
          <p className="mt-2 font-display italic text-xl text-vybly-plum">{collection.subtitle}</p>
          <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-vybly-muted">
            {collection.description}
          </p>

          <div className="mt-6 flex items-center gap-4 border-t border-vybly-border pt-6">
            <div className="flex gap-1.5">
              {(collection.palette || []).map((hex) => (
                <span
                  key={hex}
                  className="h-4 w-4 rounded-full border border-vybly-border"
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
            <span className="text-[13px] text-vybly-ink">
              Complete edit: <strong>{formatPrice(collection.totalPrice)}</strong>
            </span>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              onClick={handleAddBundle}
              disabled={addingAll || !collection.products?.length}
              className="btn-primary px-7 py-3"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
              {addingAll ? 'Adding pieces...' : 'Add Full Edit to Bag'}
            </button>
            <button onClick={handleSave} className="btn-secondary">
              <Bookmark
                className={`h-4 w-4 ${collection.isSaved ? 'fill-vybly-plum text-vybly-plum' : ''}`}
                strokeWidth={1.5}
              />
              {collection.isSaved ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>
        </div>
      </div>

      <section className="mt-16">
        <div className="border-b border-vybly-border pb-4">
          <p className="editorial-kicker">Featured Pieces</p>
          <h2 className="mt-1 font-display text-3xl text-vybly-ink">
            In this edit ({collection.productCount})
          </h2>
        </div>
        <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {(collection.products || []).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
