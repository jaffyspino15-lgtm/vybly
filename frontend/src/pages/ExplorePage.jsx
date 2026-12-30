import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import ProductCard from '../components/ProductCard.jsx';
import AestheticIcon from '../components/AestheticIcon.jsx';

export default function ExplorePage() {
  const { categories, aesthetics, activeBlend } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [aesthetic, setAesthetic] = useState(searchParams.get('aesthetic') || 'all');
  const [maxPrice, setMaxPrice] = useState(Number(searchParams.get('maxPrice')) || 6000);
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
          maxPrice: maxPrice < 6000 ? maxPrice : undefined,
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
    if (maxPrice < 6000) nextParams.set('maxPrice', String(maxPrice));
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
    setMaxPrice(6000);
    setSort('match');
    setUseActiveBlend(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip-soft">
            <Compass className="h-3.5 w-3.5 text-violet-600" />
            Curated Catalog
          </span>
          <h1 className="mt-2 text-3xl font-bold text-vybly-ink sm:text-4xl">
            Explore by feeling
          </h1>
          <p className="mt-1 text-sm text-vybly-muted">
            {loading ? 'Tuning matches...' : `${products.length} dresses, layers & accessories matched to your vibe`}
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-bold text-vybly-ink border border-violet-200/70">
          <input
            type="checkbox"
            checked={useActiveBlend}
            onChange={(e) => setUseActiveBlend(e.target.checked)}
            className="h-4 w-4 accent-violet-600"
          />
          Rank by active blend
        </label>
      </div>

      {/* Filters bar */}
      <div className="mt-6 rounded-3xl glass-panel p-4 sm:p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search satin dress, kitten heels, pearl necklace..."
              className="input-soft pl-10"
            />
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
              <option value="price_asc">Sort: Price Low → High</option>
              <option value="price_desc">Sort: Price High → Low</option>
              <option value="rating">Sort: Top Rated</option>
            </select>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white/75 border border-violet-200/70 px-4 py-2 md:col-span-4">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-violet-600" />
            <div className="flex-1">
              <div className="flex justify-between text-[11px] font-bold text-vybly-muted">
                <span>Max price</span>
                <span className="text-vybly-ink">{maxPrice >= 6000 ? 'Any' : `₹${maxPrice.toLocaleString('en-IN')}`}</span>
              </div>
              <input
                type="range"
                min={800}
                max={6000}
                step={200}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="vibe-slider mt-1 w-full"
              />
            </div>
          </div>
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCategory('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              category === 'all' ? 'bg-vybly-ink text-white' : 'bg-white/75 text-vybly-ink hover:bg-white'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              onClick={() => setCategory(cat.slug)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                category === cat.slug
                  ? 'bg-vybly-ink text-white'
                  : 'bg-white/75 text-vybly-ink hover:bg-white'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Aesthetic pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setAesthetic('all')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              aesthetic === 'all'
                ? 'bg-violet-600 text-white'
                : 'bg-violet-50/80 text-vybly-ink hover:bg-violet-100'
            }`}
          >
            All Vibes
          </button>
          {aesthetics.map((aes) => (
            <button
              key={aes.slug}
              onClick={() => setAesthetic(aes.slug)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                aesthetic === aes.slug
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'bg-white/80 text-vybly-ink hover:bg-white border border-violet-100'
              }`}
            >
              <AestheticIcon slug={aes.slug} className="h-3.5 w-3.5" />
              {aes.name}
            </button>
          ))}
          {(search || category !== 'all' || aesthetic !== 'all' || maxPrice < 6000) && (
            <button
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
            >
              <X className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-3xl bg-white/60 border border-white" />
          ))}
        </div>
      ) : fetchError ? (
        <div className="mt-12 rounded-4xl glass-panel p-12 text-center">
          <SearchX className="mx-auto h-10 w-10 text-rose-400" />
          <h3 className="mt-3 text-xl font-bold text-vybly-ink">Couldn&apos;t load products</h3>
          <p className="mt-1 text-sm text-vybly-muted">{fetchError}</p>
          <button onClick={() => setReloadKey((k) => k + 1)} className="btn-primary mt-5">
            Try again
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="mt-12 rounded-4xl glass-panel p-12 text-center">
          <SearchX className="mx-auto h-10 w-10 text-violet-400" />
          <h3 className="mt-3 text-xl font-bold text-vybly-ink">No matching vibes yet</h3>
          <p className="mt-1 text-sm text-vybly-muted">
            Try raising your max price or exploring a broader aesthetic filter.
          </p>
          <button onClick={clearFilters} className="btn-primary mt-5">
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
