import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Lock, ShoppingBag, Star, Waves } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';
import ProductCard from '../components/ProductCard.jsx';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { favoriteIds, toggleFavorite, addToCart } = useApp();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .getProduct(slug)
      .then((res) => {
        if (!alive) return;
        setProduct(res.product);
        setRelated(res.related || []);
      })
      .catch(() => {
        if (alive) setProduct(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-[420px] animate-pulse rounded-4xl bg-white/60" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-vybly-ink">Product not found</h2>
        <Link to="/explore" className="btn-primary mt-5">
          Explore catalog
        </Link>
      </div>
    );
  }

  const isFav = favoriteIds.has(product.id) || product.isFavorite;
  const topTags = Object.entries(product.tags || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to="/explore" className="btn-ghost mb-4 inline-flex !px-2">
        <ArrowLeft className="h-4 w-4" /> Back to explore
      </Link>

      <div className="grid gap-8 rounded-[2.5rem] glass-panel p-5 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl bg-violet-50 aspect-[4/3]">
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <span className="chip-soft">
              {product.category_name} · {product.brand}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-500">
              <Star className="h-4 w-4 fill-current" />
              {product.rating}
              <span className="font-normal text-vybly-muted">({product.reviews_count})</span>
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-bold text-vybly-ink">{product.name}</h1>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-3xl font-extrabold text-vybly-ink">
              {formatPrice(product.price)}
            </span>
            {product.matchScore !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-100/80 px-3 py-1 text-xs font-bold text-violet-700">
                <Waves className="h-3.5 w-3.5" />
                {product.matchScore}% vibe match
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-vybly-muted">{product.description}</p>

          {/* Palette */}
          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
              Color Palette
            </div>
            <div className="mt-2 flex gap-2">
              {(product.palette || []).map((hex) => (
                <div
                  key={hex}
                  className="flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 border border-white text-[11px] font-semibold"
                >
                  <span
                    className="h-4 w-4 rounded-full border border-black/10"
                    style={{ backgroundColor: hex }}
                  />
                  {hex}
                </div>
              ))}
            </div>
          </div>

          {/* Aesthetic affinity */}
          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
              Aesthetic Affinity
            </div>
            <div className="mt-2 space-y-2">
              {topTags.map(([slugKey, w]) => (
                <div key={slugKey} className="flex items-center gap-3">
                  <span className="w-28 text-xs font-bold capitalize text-vybly-ink">
                    {slugKey.replace('-', ' ')}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-violet-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-400"
                      style={{ width: `${Math.round(w * 100)}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs font-bold text-vybly-muted">
                    {Math.round(w * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Materials */}
          {product.materials?.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {product.materials.map((m) => (
                <span key={m} className="rounded-full bg-white/75 border border-white px-3 py-1 text-xs font-semibold text-vybly-muted">
                  {m}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto flex flex-wrap gap-2.5 pt-6">
            <button onClick={() => addToCart(product.id, 1)} className="btn-primary flex-1 py-3">
              <ShoppingBag className="h-4 w-4" />
              Add to Cart
            </button>
            <button
              onClick={() => addToCart(product.id, 1, true)}
              className="btn-secondary py-3"
              title="Add and lock in Smart Vibe Cart"
            >
              <Lock className="h-4 w-4 text-violet-600" />
              Add &amp; Lock
            </button>
            <button
              onClick={() => toggleFavorite(product.id)}
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition ${
                isFav
                  ? 'border-pink-500 bg-pink-500 text-white'
                  : 'border-violet-200 bg-white/85 text-vybly-ink hover:bg-white'
              }`}
              aria-label="Favorite"
            >
              <Heart className={`h-5 w-5 ${isFav ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-2xl font-bold text-vybly-ink">Harmonizes with this piece</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
