import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, LayoutGrid, ShoppingBag } from 'lucide-react';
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
    showToast(isSaved ? 'Bookmarked collection' : 'Removed bookmark', 'info');
  };

  const handleAddBundle = async () => {
    if (!collection?.products?.length) return;
    if (!requireAuthAction('Sign in to add this full set to your cart')) return;
    setAddingAll(true);
    try {
      for (const product of collection.products) {
        await addToCart(product.id, 1);
      }
      showToast(`Added all ${collection.products.length} items from ${collection.title}`);
    } finally {
      setAddingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="h-80 animate-pulse rounded-4xl bg-white/60" />
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-vybly-ink">Collection not found</h2>
        <Link to="/collections" className="btn-primary mt-5">
          Back to collections
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link to="/collections" className="btn-ghost mb-4 inline-flex !px-2">
        <ArrowLeft className="h-4 w-4" /> All collections
      </Link>

      <div className="overflow-hidden rounded-[2.5rem] glass-panel">
        <div className="grid md:grid-cols-12">
          <div className="relative min-h-[260px] md:col-span-6">
            <img
              src={collection.cover_image}
              alt={collection.title}
              className="h-full w-full object-cover"
              onError={(e) => {
                if (collection.fallback_image) e.currentTarget.src = collection.fallback_image;
              }}
            />
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-10 md:col-span-6">
            <div className="flex flex-wrap gap-1.5">
              {(collection.aesthetic_slugs || []).map((s) => (
                <span key={s} className="chip-soft capitalize">
                  {s.replace('-', ' ')}
                </span>
              ))}
            </div>
            <h1 className="mt-3 text-3xl font-bold text-vybly-ink sm:text-4xl">
              {collection.title}
            </h1>
            <p className="mt-1 text-base font-medium text-violet-700">{collection.subtitle}</p>
            <p className="mt-3 text-sm text-vybly-muted leading-relaxed">{collection.description}</p>

            <div className="mt-5 flex items-center gap-3">
              <div className="flex gap-1.5">
                {(collection.palette || []).map((hex) => (
                  <span
                    key={hex}
                    className="h-6 w-6 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
              <span className="text-sm font-extrabold text-vybly-ink">
                Full Set: {formatPrice(collection.totalPrice)}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                onClick={handleAddBundle}
                disabled={addingAll || !collection.products?.length}
                className="btn-primary"
              >
                <ShoppingBag className="h-4 w-4" />
                {addingAll ? 'Adding set...' : 'Add Full Set to Cart'}
              </button>
              <button onClick={handleSave} className="btn-secondary">
                <Bookmark className={`h-4 w-4 ${collection.isSaved ? 'fill-violet-600 text-violet-600' : ''}`} />
                {collection.isSaved ? 'Bookmarked' : 'Bookmark'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-vybly-ink">
          <LayoutGrid className="h-5 w-5 text-violet-600" />
          Pieces in this collection ({collection.productCount})
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(collection.products || []).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
