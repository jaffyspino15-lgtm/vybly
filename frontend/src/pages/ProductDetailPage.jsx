import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Lock, ShoppingBag, Star } from 'lucide-react';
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
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 aspect-[3/4] animate-pulse bg-vybly-blush/50" />
          <div className="lg:col-span-6 space-y-4 pt-6">
            <div className="h-4 w-32 animate-pulse bg-vybly-border/60" />
            <div className="h-10 w-3/4 animate-pulse bg-vybly-border/60" />
            <div className="h-6 w-28 animate-pulse bg-vybly-border/60" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h2 className="font-display text-3xl text-vybly-ink">Piece not found</h2>
        <p className="mt-2 text-sm text-vybly-muted">
          This item may have been removed from the seasonal edit.
        </p>
        <Link to="/explore" className="btn-primary mt-6">
          Explore collection
        </Link>
      </div>
    );
  }

  const isFav = favoriteIds.has(product.id) || product.isFavorite;
  const topTags = Object.entries(product.tags || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 sm:px-8">
      <Link
        to="/explore"
        className="mb-8 inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.12em] text-vybly-muted hover:text-vybly-ink transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} /> Back to collection
      </Link>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-6">
          <div className="aspect-[3/4] overflow-hidden border border-vybly-border bg-vybly-blush/40">
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <span className="editorial-kicker">
              {product.brand} · {product.category_name}
            </span>
            <span className="inline-flex items-center gap-1 text-[12px] text-vybly-muted">
              <Star className="h-3.5 w-3.5 fill-vybly-champagne text-vybly-champagne" />
              <span className="text-vybly-ink font-medium">{product.rating}</span>
              <span>({product.reviews_count})</span>
            </span>
          </div>

          <h1 className="mt-3 font-display text-4xl font-normal leading-tight text-vybly-ink sm:text-[2.75rem]">
            {product.name}
          </h1>

          <div className="mt-4 flex items-center gap-4 border-b border-vybly-border pb-6">
            <span className="text-2xl font-normal tracking-[0.02em] text-vybly-ink">
              {formatPrice(product.price)}
            </span>
            {product.matchScore !== undefined && (
              <span className="chip-soft">{product.matchScore}% vibe match</span>
            )}
          </div>

          <p className="mt-6 text-[14px] leading-relaxed text-vybly-muted">
            {product.description}
          </p>

          {/* Color Palette */}
          {product.palette?.length > 0 && (
            <div className="mt-7">
              <div className="editorial-kicker">Color Palette</div>
              <div className="mt-3 flex flex-wrap gap-3">
                {product.palette.map((hex) => (
                  <div
                    key={hex}
                    className="inline-flex items-center gap-2 border border-vybly-border bg-vybly-cream px-3 py-1.5 text-[11px] uppercase tracking-[0.06em] text-vybly-charcoal"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                    {hex}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Materials */}
          {product.materials?.length > 0 && (
            <div className="mt-7">
              <div className="editorial-kicker">Materials</div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.materials.map((m) => (
                  <span
                    key={m}
                    className="border border-vybly-border bg-transparent px-3 py-1 text-[12px] text-vybly-charcoal"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Aesthetic Fit */}
          {topTags.length > 0 && (
            <div className="mt-7">
              <div className="editorial-kicker">Aesthetic Alignment</div>
              <div className="mt-3 space-y-2.5">
                {topTags.map(([aesSlug, weight]) => (
                  <div key={aesSlug} className="flex items-center gap-3 text-[12px]">
                    <span className="w-28 capitalize text-vybly-charcoal">
                      {aesSlug.replace('-', ' ')}
                    </span>
                    <div className="h-[3px] flex-1 bg-vybly-border">
                      <div
                        className="h-full bg-vybly-plum"
                        style={{ width: `${Math.round(weight * 100)}%` }}
                      />
                    </div>
                    <span className="w-9 text-right text-vybly-muted">
                      {Math.round(weight * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-9 flex flex-wrap gap-3">
            <button
              onClick={() => addToCart(product.id, 1)}
              className="btn-primary flex-1 py-3.5"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
              Add to Bag
            </button>
            <button
              onClick={() => addToCart(product.id, 1, true)}
              className="btn-secondary px-4"
              title="Add & lock in Smart Vibe Bag"
            >
              <Lock className="h-4 w-4" strokeWidth={1.5} />
              Lock
            </button>
            <button
              onClick={() => toggleFavorite(product.id)}
              className={`btn-secondary px-4 ${
                isFav ? 'border-vybly-plum bg-vybly-blush text-vybly-plum' : ''
              }`}
              aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} strokeWidth={1.5} />
            </button>
          </div>

          <p className="mt-4 text-[12px] text-vybly-subtle">
            Complimentary shipping on orders over ₹2,999. Easy 14-day exchanges.
          </p>
        </div>
      </div>

      {/* Related Pieces */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-vybly-border pt-14">
          <p className="editorial-kicker">Complete the look</p>
          <h2 className="mt-2 font-display text-3xl text-vybly-ink">Pairs harmoniously with</h2>
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
