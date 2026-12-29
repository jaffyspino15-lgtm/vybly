import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Star, Waves } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatPrice } from '../lib/color.js';

export default function ProductCard({ product, compact = false }) {
  const { favoriteIds, toggleFavorite, addToCart } = useApp();
  const isFav = favoriteIds.has(product.id) || product.isFavorite;

  return (
    <div className="group glass-card relative flex flex-col overflow-hidden rounded-3xl">
      {/* Image */}
      <Link to={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-violet-50">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Subtle gradient sheen */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-vybly-ink/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Match score pill */}
        {product.matchScore !== undefined && (
          <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-vybly-ink shadow-sm backdrop-blur-md">
            <Waves className="h-3 w-3 text-violet-500" />
            {product.matchScore}% vibe
          </div>
        )}

        {/* Palette dots */}
        <div className="absolute bottom-3 left-3 flex items-center -space-x-1">
          {(product.palette || []).slice(0, 3).map((hex) => (
            <span
              key={hex}
              className="h-4 w-4 rounded-full border-2 border-white shadow-sm"
              style={{ backgroundColor: hex }}
              title={hex}
            />
          ))}
        </div>
      </Link>

      {/* Favorite button */}
      <button
        type="button"
        onClick={() => toggleFavorite(product.id)}
        className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition active:scale-90 ${
          isFav
            ? 'bg-pink-500 text-white shadow-md'
            : 'bg-white/85 text-vybly-ink hover:bg-white'
        }`}
        aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
      >
        <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
      </button>

      {/* Details */}
      <div className={`flex flex-1 flex-col ${compact ? 'p-3.5' : 'p-4'}`}>
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-vybly-muted">
          <span className="truncate">{product.category_name || product.brand}</span>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-amber-500">
            <Star className="h-3 w-3 fill-current" />
            {product.rating}
          </span>
        </div>

        <Link to={`/products/${product.slug}`} className="mt-1">
          <h3 className="line-clamp-1 font-display text-base font-bold text-vybly-ink transition-colors group-hover:text-violet-700">
            {product.name}
          </h3>
        </Link>

        {!compact && product.reasons?.length > 0 && (
          <p className="mt-1 line-clamp-1 text-xs font-medium text-violet-600/90">
            {product.reasons[0]}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-3">
          <div>
            <span className="text-lg font-extrabold text-vybly-ink">{formatPrice(product.price)}</span>
            {product.slot_type && (
              <span className="ml-1.5 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold capitalize text-violet-600">
                {product.slot_type}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => addToCart(product.id, 1)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-vybly-ink text-white transition hover:bg-violet-700 active:scale-90 shadow-sm"
            aria-label={`Add ${product.name} to cart`}
            title="Add to cart"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
