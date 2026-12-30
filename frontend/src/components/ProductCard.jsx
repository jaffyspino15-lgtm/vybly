import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatPrice } from '../lib/color.js';

export default function ProductCard({ product, compact = false }) {
  const { favoriteIds, toggleFavorite, addToCart } = useApp();
  const isFav = favoriteIds.has(product.id) || product.isFavorite;

  return (
    <article className="group flex flex-col bg-transparent">
      {/* Portrait fashion image frame */}
      <div className="relative aspect-[3/4] overflow-hidden bg-vybly-blush/50 border border-vybly-border/80">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
        </Link>

        {/* Match score subtle editorial tag */}
        {product.matchScore !== undefined && (
          <span className="pointer-events-none absolute left-3 top-3 bg-vybly-ivory/92 px-2 py-0.5 text-[10px] font-medium tracking-[0.1em] uppercase text-vybly-ink backdrop-blur-sm">
            {product.matchScore}% match
          </span>
        )}

        {/* Favorite toggle */}
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
            isFav
              ? 'bg-vybly-plum text-vybly-ivory'
              : 'bg-vybly-ivory/85 text-vybly-ink hover:bg-vybly-ivory'
          }`}
          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} strokeWidth={1.6} />
        </button>

        {/* Quick add bar slides up gently on hover */}
        <button
          type="button"
          onClick={() => addToCart(product.id, 1)}
          className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-vybly-ink/90 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-vybly-ivory opacity-0 transition-all duration-300 group-hover:opacity-100 hover:bg-vybly-plum"
          aria-label={`Add ${product.name} to bag`}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
          Add to bag
        </button>
      </div>

      {/* Editorial caption */}
      <div className={`flex flex-1 flex-col ${compact ? 'pt-2.5' : 'pt-3.5'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-vybly-subtle">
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
          <h3 className="line-clamp-1 font-display text-[19px] font-normal leading-snug text-vybly-ink transition-colors group-hover:text-vybly-plum">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto flex items-baseline justify-between gap-2 pt-1.5">
          <span className="text-[13px] font-normal tracking-[0.02em] text-vybly-charcoal">
            {formatPrice(product.price)}
          </span>
          {!compact && product.category_name && (
            <span className="text-[11px] text-vybly-subtle">{product.category_name}</span>
          )}
        </div>
      </div>
    </article>
  );
}
