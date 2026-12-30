import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import ProductCard from '../components/ProductCard.jsx';

const MAX_PRICE_LIMIT = 8000;
const PRICE_CHIPS = [
  { label: 'Any price', value: MAX_PRICE_LIMIT },
  { label: 'Under ₹2,000', value: 2000 },
  { label: 'Under ₹3,500', value: 3500 },
  { label: 'Under ₹5,000', value: 5000 },
];

export default function ExplorePage() {
  const { categories, aesthetics, activeBlend } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [aesthetic, setAesthetic] = useState(searchParams.get('aesthetic') || 'all');
  const [maxPrice, setMaxPrice] = useState(Number(searchParams.get('maxPrice')) || MAX_PRICE_LIMIT);
  const [sort, setSort] = useState(searchParams.get('sort') || 'match');
  const [useActiveBlend, setUseActiveBlend] = useState(true);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setFetchError('');
      try {
        const res = await api.listProducts({
          search: search.trim() || undefined,
          category: category !== 'all' ? category : undefined,
          aesthetic: aesthetic !== 'all' ? aesthetic : undefined,
          maxPrice: maxPrice < MAX_PRICE_LIMIT ? maxPrice : undefined,
          sort,
          blend: useActiveBlend && aesthetic === 'all' ? activeBlend : undefined,
        });
        if (!alive) return;
        setProducts(res.products || []);
      } catch (err) {
        if (alive) {
          setProducts([]);
          setFetchError(err.message || 'Could not load products right now.');
        }
      } finally {
        if (alive) setLoading(false);
      }
    }, 180);

    const nextParams = new URLSearchParams();
    if (search.trim()) nextParams.set('search', search.trim());
    if (category !== 'all') nextParams.set('category', category);
    if (aesthetic !== 'all') nextParams.set('aesthetic', aesthetic);
    if (maxPrice < MAX_PRICE_LIMIT) nextParams.set('maxPrice', String(maxPrice));
    if (sort !== 'match') nextParams.set('sort', sort);
    setSearchParams(nextParams, { replace: true });

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [search, category, aesthetic, maxPrice, sort, useActiveBlend, activeBlend, reloadKey, setSearchParams]);

  const clearFilters = () => {
    setSearch('');
    setCategory('all');
    setAesthetic('all');
    setMaxPrice(MAX_PRICE_LIMIT);
    setSort('match');
    setUseActiveBlend(true);
  };

  const hasActiveFilters =
    search || category !== 'all' || aesthetic !== 'all' || maxPrice < MAX_PRICE_LIMIT;

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-vybly-border pb-6">
        <div>
          <p className="editorial-kicker">The Collection</p>
          <h1 className="mt-2 font-display text-4xl font-medium text-vybly-text sm:text-5xl">
            Explore by feeling
          </h1>
          <p className="mt-2 text-[13px] text-vybly-muted">
            {loading
              ? 'Loading pieces...'
              : `${products.length} ${products.length === 1 ? 'piece' : 'pieces'} matched to your filters`}
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 border border-vybly-border bg-vybly-card px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.1em] text-vybly-text">
          <input
            type="checkbox"
            checked={useActiveBlend}
            onChange={(e) => setUseActiveBlend(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#79536b]"
          />
          Rank by active blend
        </label>
      </div>

      {/* Filters Card */}
      <div className="mt-8 space-y-5 border border-vybly-border bg-vybly-card p-5 sm:p-6">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" strokeWidth={1.6} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search slip dress, Mary Janes, baguette bag, gold hoops..."
              className="input-soft pl-10 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-2.5 text-vybly-muted hover:text-vybly-text"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input-soft"
              aria-label="Sort products"
            >
              <option value="match">Sort: Best Vibe Match</option>
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Sort: Price Low to High</option>
              <option value="price_desc">Sort: Price High to Low</option>
              <option value="rating">Sort: Top Rated</option>
            </select>
          </div>

          <div className="flex items-center gap-3 border border-vybly-border bg-vybly-bg px-4 py-2 md:col-span-4">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-vybly-primary" strokeWidth={1.6} />
            <div className="flex-1">
              <div className="flex justify-between text-[11px] uppercase tracking-[0.1em] text-vybly-muted">
                <span>Max price</span>
                <span className="font-medium text-vybly-text">
                  {maxPrice >= MAX_PRICE_LIMIT ? 'Any' : `₹${maxPrice.toLocaleString('en-IN')}`}
                </span>
              </div>
              <input
                type="range"
                min={800}
                max={MAX_PRICE_LIMIT}
                step={200}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="vibe-slider mt-1.5 w-full"
              />
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCategory('all')}
            className={`border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.1em] transition-colors ${
              category === 'all'
                ? 'border-vybly-primary bg-vybly-primary text-vybly-bg font-medium'
                : 'border-vybly-border bg-vybly-bg text-vybly-text hover:bg-vybly-accent'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              onClick={() => setCategory(cat.slug)}
              className={`border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.1em] transition-colors ${
                category === cat.slug
                  ? 'border-vybly-primary bg-vybly-primary text-vybly-bg font-medium'
                  : 'border-vybly-border bg-vybly-bg text-vybly-text hover:bg-vybly-accent'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Quick Price & Mood Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-vybly-border pt-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-[11px] uppercase tracking-[0.14em] text-vybly-muted">Mood:</span>
            <button
              onClick={() => setAesthetic('all')}
              className={`text-[12px] transition-colors ${
                aesthetic === 'all'
                  ? 'font-medium text-vybly-primary underline underline-offset-4'
                  : 'text-vybly-muted hover:text-vybly-text'
              }`}
            >
              All
            </button>
            {aesthetics.map((aes) => (
              <button
                key={aes.slug}
                onClick={() => setAesthetic(aes.slug)}
                className={`text-[12px] transition-colors ${
                  aesthetic === aes.slug
                    ? 'font-medium text-vybly-primary underline underline-offset-4'
                    : 'text-vybly-muted hover:text-vybly-text'
                }`}
              >
                {aes.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRICE_CHIPS.map((chip) => (
              <button
                key={chip.value}
                onClick={() => setMaxPrice(chip.value)}
                className={`border px-2.5 py-1 text-[10px] uppercase tracking-[0.08em] transition-colors ${
                  maxPrice === chip.value
                    ? 'border-vybly-primary bg-vybly-accent font-medium text-vybly-text'
                    : 'border-vybly-border bg-vybly-bg text-vybly-muted hover:text-vybly-text'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Filters Summary */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 border-t border-vybly-border pt-3">
            <span className="text-[10px] uppercase tracking-[0.14em] text-vybly-muted">Active:</span>
            {search && (
              <button onClick={() => setSearch('')} className="chip-soft">
                “{search}” <X className="h-3 w-3" />
              </button>
            )}
            {category !== 'all' && (
              <button onClick={() => setCategory('all')} className="chip-soft">
                {category} <X className="h-3 w-3" />
              </button>
            )}
            {aesthetic !== 'all' && (
              <button onClick={() => setAesthetic('all')} className="chip-soft">
                {aesthetic.replace('-', ' ')} <X className="h-3 w-3" />
              </button>
            )}
            {maxPrice < MAX_PRICE_LIMIT && (
              <button onClick={() => setMaxPrice(MAX_PRICE_LIMIT)} className="chip-soft">
                ≤ ₹{maxPrice.toLocaleString('en-IN')} <X className="h-3 w-3" />
              </button>
            )}
            <button
              onClick={clearFilters}
              className="ml-auto text-[11px] font-medium uppercase tracking-[0.1em] text-vybly-primary hover:underline"
            >
              Reset all
            </button>
          </div>
        )}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="border border-vybly-border bg-vybly-card p-3 space-y-3">
              <div className="aspect-[3/4] animate-pulse bg-vybly-accent/60" />
              <div className="h-3 w-1/3 animate-pulse bg-vybly-border/60" />
              <div className="h-5 w-3/4 animate-pulse bg-vybly-border/60" />
            </div>
          ))}
        </div>
      ) : fetchError ? (
        <div className="mt-12 border border-rose-300 bg-vybly-card p-12 text-center">
          <SearchX className="mx-auto h-8 w-8 text-rose-500" strokeWidth={1.5} />
          <h3 className="mt-3 font-display text-2xl text-vybly-text">Could not load collection</h3>
          <p className="mt-1 text-sm text-vybly-muted">{fetchError}</p>
          <button onClick={() => setReloadKey((k) => k + 1)} className="btn-primary mt-6">
            Try again
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="mt-12 border border-vybly-border bg-vybly-card p-12 text-center">
          <SearchX className="mx-auto h-8 w-8 text-vybly-primary" strokeWidth={1.5} />
          <h3 className="mt-3 font-display text-2xl text-vybly-text">No pieces match your filters</h3>
          <p className="mt-1 text-sm text-vybly-muted">
            Try increasing your price ceiling or clearing a mood filter.
          </p>
          <button onClick={clearFilters} className="btn-primary mt-6">
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
