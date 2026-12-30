import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatPrice } from '../lib/color.js';

export default function ProductCard({ product, compact = false }) {
  const { favoriteIds, toggleFavorite, addToCart } = useApp();
  const isFav = favoriteIds.has(product.id) || product.isFavorite;

  return (
    <article className="group flex flex-col border border-vybly-border bg-vybly-card transition-all duration-300 hover:border-vybly-primary hover:shadow-card">
      {/* Portrait fashion image frame */}
      <div className="relative aspect-[3/4] overflow-hidden bg-vybly-bg">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
        </Link>

        {/* Match score badge */}
        {product.matchScore !== undefined && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 border border-vybly-border bg-vybly-accent/95 px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] uppercase text-vybly-text">
            {product.matchScore}% match
          </span>
        )}

        {/* Favorite button */}
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
            isFav
              ? 'border-vybly-primary bg-vybly-primary text-vybly-bg'
              : 'border-vybly-border bg-vybly-bg/90 text-vybly-text hover:bg-vybly-accent'
          }`}
          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} strokeWidth={1.6} />
        </button>

        {/* Always-accessible quick add on hover (touch-friendly via footer button too) */}
        <button
          type="button"
          onClick={() => addToCart(product.id, 1)}
          className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-vybly-primary/95 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-vybly-bg opacity-0 transition-all duration-300 group-hover:opacity-100 hover:bg-vybly-primary-hover"
          aria-label={`Add ${product.name} to bag`}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
          Add to bag
        </button>
      </div>

      {/* Details */}
      <div className={`flex flex-1 flex-col ${compact ? 'p-3' : 'p-3.5'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-medium uppercase tracking-[0.12em] text-vybly-muted">
            {product.brand || product.category_name}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {(product.palette || []).slice(0, 3).map((hex) => (
              <span
                key={hex}
                className="h-2.5 w-2.5 rounded-full border border-vybly-border"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
        </div>

        <Link to={`/products/${product.slug}`} className="mt-1">
          <h3 className="line-clamp-1 font-display text-[19px] font-medium leading-snug text-vybly-text transition-colors group-hover:text-vybly-primary">
            {product.name}
          </h3>
        </Link>

        {!compact && product.reasons?.length > 0 && (
          <p className="mt-0.5 line-clamp-1 text-[11px] text-vybly-primary">
            {product.reasons[0]}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <span className="text-[14px] font-medium text-vybly-text">
            {formatPrice(product.price)}
          </span>
          <button
            type="button"
            onClick={() => addToCart(product.id, 1)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-vybly-border bg-vybly-bg text-vybly-text transition-colors hover:bg-vybly-primary hover:border-vybly-primary hover:text-vybly-bg sm:hidden"
            aria-label={`Quick add ${product.name}`}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          {!compact && product.category_name && (
            <span className="hidden text-[11px] text-vybly-muted sm:inline">
              {product.category_name}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
