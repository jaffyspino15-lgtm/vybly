import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import ProductCard from '../components/ProductCard.jsx';
import { formatPrice } from '../lib/color.js';

const CATEGORY_SHOWCASE = [
  {
    slug: 'dresses',
    title: 'Dresses',
    subtitle: 'Slip, corset, knit & evening silhouettes',
    image: '/images/catalog/champagne-slip-dress.jpg',
    fallback: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80',
  },
  {
    slug: 'shoes',
    title: 'Shoes',
    subtitle: 'Ballet flats, Mary Janes, heels & boots',
    image: '/images/catalog/blush-ballet-flats.jpg',
    fallback: 'https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?auto=format&fit=crop&w=800&q=80',
  },
  {
    slug: 'bags',
    title: 'Bags',
    subtitle: 'Baguette, shoulder, tote & crossbody',
    image: '/images/catalog/cream-shoulder-bag.jpg',
    fallback: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
  },
  {
    slug: 'jewelry',
    title: 'Jewelry',
    subtitle: 'Gold hoops, pearls, silver chains & rings',
    image: '/images/catalog/gold-hoop-earrings.jpg',
    fallback: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80',
  },
];

export default function HomePage() {
  const { aesthetics, activeBlend, setActiveBlend, showToast } = useApp();
  const [featured, setFeatured] = useState([]);
  const [collections, setCollections] = useState([]);
  const [previewCart, setPreviewCart] = useState(null);
  const [previewBudget, setPreviewBudget] = useState(12000);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoadError('');
      try {
        const [prodRes, colRes, cartRes] = await Promise.all([
          api.listProducts({ blend: activeBlend, sort: 'match' }),
          api.listCollections(),
          api.smartPreviewCart({ budget: previewBudget, blend: activeBlend }),
        ]);
        if (!alive) return;
        setFeatured((prodRes.products || []).slice(0, 8));
        setCollections((colRes.collections || []).filter((c) => c.is_curated).slice(0, 3));
        setPreviewCart(cartRes.cart || null);
      } catch (err) {
        if (alive) setLoadError(err.message || 'Could not load catalog right now.');
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [activeBlend, previewBudget, reloadKey]);

  const handleQuickVibe = async (slug) => {
    await setActiveBlend([{ slug, percentage: 100 }]);
    showToast(`Switched mood to ${slug.replace('-', ' ')}`);
  };

  return (
    <div className="bg-vybly-bg">
      {/* Editorial Hero */}
      <section className="border-b border-vybly-border bg-vybly-card/65">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-14 sm:px-8 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-6">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="editorial-kicker"
            >
              Contemporary Women&apos;s Edit
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-4 font-display text-5xl font-medium leading-[1.04] tracking-[-0.02em] text-vybly-text sm:text-6xl lg:text-[4.25rem]"
            >
              Shop the <span className="italic text-vybly-primary">feeling</span>, dressed with quiet precision.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-5 max-w-md text-[15px] leading-relaxed text-vybly-muted"
            >
              Discover dresses, sculptural shoes, minimalist bags, and fine jewelry — tailored to
              your mood, preferred silhouettes, and budget.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link to="/explore" className="btn-primary px-7 py-3">
                Explore Collection
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
              <Link to="/outfit" className="btn-secondary px-6 py-3">
                Build an Outfit
              </Link>
            </motion.div>

            {/* Quick Mood Selector */}
            <div className="mt-10 border-t border-vybly-border pt-6">
              <p className="mb-3 text-[11px] uppercase tracking-[0.16em] text-vybly-muted">
                Tune your current mood
              </p>
              <div className="flex flex-wrap gap-2">
                {aesthetics.slice(0, 8).map((aes) => {
                  const isActive = activeBlend.some((b) => b.slug === aes.slug);
                  return (
                    <button
                      key={aes.slug}
                      onClick={() => handleQuickVibe(aes.slug)}
                      className={`border px-3 py-1.5 text-[11px] tracking-[0.06em] transition-colors ${
                        isActive
                          ? 'border-vybly-primary bg-vybly-primary text-vybly-bg'
                          : 'border-vybly-border bg-vybly-bg text-vybly-text hover:bg-vybly-accent'
                      }`}
                    >
                      {aes.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Editorial Photography */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="lg:col-span-6"
          >
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-7 overflow-hidden border border-vybly-border bg-vybly-bg">
                <div className="aspect-[3/4]">
                  <img
                    src="/images/catalog/champagne-slip-dress.jpg"
                    alt="Champagne bias satin slip dress"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=80';
                    }}
                  />
                </div>
              </div>
              <div className="col-span-5 flex flex-col gap-4">
                <div className="overflow-hidden border border-vybly-border bg-vybly-bg">
                  <div className="aspect-[3/4]">
                    <img
                      src="/images/catalog/cream-shoulder-bag.jpg"
                      alt="Cream leather baguette shoulder bag"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=700&q=80';
                      }}
                    />
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between border border-vybly-border bg-vybly-accent p-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-vybly-muted">
                      Active Blend
                    </p>
                    <p className="mt-1 font-display text-lg font-medium text-vybly-text capitalize">
                      {activeBlend.map((b) => `${b.slug.replace('-', ' ')} ${b.percentage}%`).join(' · ')}
                    </p>
                  </div>
                  <Link
                    to="/mixer"
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.12em] text-vybly-primary hover:underline"
                  >
                    Refine blend <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Shop by Department */}
      <section className="mx-auto max-w-7xl px-6 py-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-vybly-border pb-5">
          <div>
            <p className="editorial-kicker">Departments</p>
            <h2 className="mt-2 font-display text-3xl text-vybly-text sm:text-4xl">
              Curated Wardrobe Essentials
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-[12px] uppercase tracking-[0.12em] text-vybly-primary hover:underline"
          >
            View all pieces <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_SHOWCASE.map((cat) => (
            <Link
              key={cat.slug}
              to={`/explore?category=${cat.slug}`}
              className="group block border border-vybly-border bg-vybly-card transition-all duration-300 hover:border-vybly-primary hover:shadow-card"
            >
              <div className="aspect-[3/4] overflow-hidden bg-vybly-bg">
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  onError={(e) => {
                    e.currentTarget.src = cat.fallback;
                  }}
                />
              </div>
              <div className="p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-medium text-vybly-text group-hover:text-vybly-primary transition-colors">
                    {cat.title}
                  </h3>
                  <ArrowRight className="h-4 w-4 text-vybly-primary transition-transform group-hover:translate-x-1" strokeWidth={1.6} />
                </div>
                <p className="mt-0.5 text-[12px] text-vybly-muted">{cat.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Personalized Feed */}
      <section className="mx-auto max-w-7xl px-6 pb-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-vybly-border pb-5">
          <div>
            <p className="editorial-kicker">Matched to your active blend</p>
            <h2 className="mt-2 font-display text-3xl text-vybly-text sm:text-4xl">
              Top Picks For You
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-[12px] uppercase tracking-[0.12em] text-vybly-primary hover:underline"
          >
            Shop all <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>

        {loadError && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-rose-300 bg-vybly-card px-5 py-3.5 text-sm text-rose-800">
            <span>{loadError}</span>
            <button onClick={() => setReloadKey((k) => k + 1)} className="btn-secondary py-1.5 text-xs">
              Retry
            </button>
          </div>
        )}

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Smart Budget Outfit Preview */}
      {previewCart && (
        <section className="border-y border-vybly-border bg-vybly-card">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="editorial-kicker">Smart Styling</p>
              <h2 className="mt-2 font-display text-3xl text-vybly-text sm:text-4xl">
                Complete look under {formatPrice(previewBudget)}
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-vybly-muted">
                Slide your target budget to see an auto-curated mix balanced across aesthetics,
                slots, and price.
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-vybly-muted">
                  <span>Budget ceiling</span>
                  <span className="font-medium text-vybly-text">{formatPrice(previewBudget)}</span>
                </div>
                <input
                  type="range"
                  min={4000}
                  max={25000}
                  step={500}
                  value={previewBudget}
                  onChange={(e) => setPreviewBudget(Number(e.target.value))}
                  className="vibe-slider mt-3 w-full"
                  aria-label="Preview budget slider"
                />
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <button onClick={() => navigate('/outfit')} className="btn-primary">
                  Open Outfit Studio
                </button>
                <button onClick={() => navigate('/cart')} className="btn-secondary">
                  <ShoppingBag className="h-3.5 w-3.5 text-vybly-primary" strokeWidth={1.6} />
                  Smart Bag
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {previewCart.items.slice(0, 4).map((item) => (
                  <Link
                    key={item.product_id}
                    to={`/products/${item.product.slug}`}
                    className="group block border border-vybly-border bg-vybly-bg p-2 transition-colors hover:border-vybly-primary"
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-vybly-card">
                      <img
                        src={item.product.image_url}
                        alt={item.product.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <p className="mt-2 truncate font-display text-[15px] font-medium text-vybly-text">
                      {item.product.name}
                    </p>
                    <p className="text-[12px] text-vybly-muted">{formatPrice(item.product.price)}</p>
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-vybly-border pt-3 text-[12px] text-vybly-muted">
                <span>{previewCart.averageMatchScore}% aesthetic cohesion</span>
                <span className="font-medium text-vybly-text">
                  Estimated total {formatPrice(previewCart.total)}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Three Versatile Styling Experiences */}
      <section className="mx-auto max-w-7xl px-6 py-16 sm:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              num: '01',
              to: '/outfit',
              title: 'Outfit Studio',
              desc: 'Pick occasion presets, toggle coats or eyewear, lock favorite pieces, swap alternatives, and add the whole look in one click.',
            },
            {
              num: '02',
              to: '/mixer',
              title: 'Vibe Mixer',
              desc: 'Start from curated mood presets or blend up to three aesthetics with live sliders — then send your mix straight to Outfit Studio or Smart Bag.',
            },
            {
              num: '03',
              to: '/swipe',
              title: 'Style Discovery',
              desc: 'Filter by department, swipe with keyboard or tap controls, undo changes, and train recommendations effortlessly.',
            },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-col justify-between border border-vybly-border bg-vybly-card p-7 transition-all hover:border-vybly-primary hover:bg-vybly-accent/45"
            >
              <div>
                <span className="inline-block bg-vybly-accent px-2 py-0.5 text-[11px] font-medium tracking-[0.14em] text-vybly-text border border-vybly-border">
                  {item.num}
                </span>
                <h3 className="mt-4 font-display text-3xl font-medium text-vybly-text group-hover:text-vybly-primary transition-colors">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-vybly-muted">{item.desc}</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-vybly-primary">
                Open studio <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Curated Seasonal Edits */}
      {collections.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pb-8 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-vybly-border pb-5">
            <div>
              <p className="editorial-kicker">Curated Edits</p>
              <h2 className="mt-2 font-display text-3xl text-vybly-text sm:text-4xl">
                Head-to-Toe Stories
              </h2>
            </div>
            <Link
              to="/collections"
              className="inline-flex items-center gap-1.5 text-[12px] uppercase tracking-[0.12em] text-vybly-primary hover:underline"
            >
              All edits <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </Link>
          </div>

          <div className="mt-8 grid gap-7 md:grid-cols-3">
            {collections.map((col) => (
              <Link
                key={col.id}
                to={`/collections/${col.slug}`}
                className="group block border border-vybly-border bg-vybly-card transition-all hover:border-vybly-primary hover:shadow-card"
              >
                <div className="aspect-[4/5] overflow-hidden bg-vybly-bg">
                  <img
                    src={col.cover_image}
                    alt={col.title}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    onError={(e) => {
                      if (col.fallback_image) e.currentTarget.src = col.fallback_image;
                    }}
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-2xl font-medium text-vybly-text group-hover:text-vybly-primary transition-colors">
                      {col.title}
                    </h3>
                    <span className="shrink-0 bg-vybly-accent px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-vybly-text border border-vybly-border">
                      {col.productCount} pcs
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] text-vybly-muted">{col.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
