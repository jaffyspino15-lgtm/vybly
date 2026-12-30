import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  GalleryHorizontalEnd,
  Layers,
  Palette,
  Shirt,
  ShoppingBag,
  Wand2,
  Waves,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import ProductCard from '../components/ProductCard.jsx';
import AestheticIcon from '../components/AestheticIcon.jsx';
import { formatPrice } from '../lib/color.js';

export default function HomePage() {
  const { aesthetics, activeBlend, activeGradient, setActiveBlend, showToast } = useApp();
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
        setCollections((colRes.collections || []).slice(0, 3));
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
    showToast(`Switched vibe to ${slug.replace('-', ' ')}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pb-8 pt-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2.5rem] glass-panel px-6 py-12 sm:px-12 sm:py-16 lg:py-20">
        {/* Ambient blurred blobs */}
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full opacity-50 blur-3xl"
          style={{ backgroundColor: '#efe4f0' }}
        />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#f5e8ed] opacity-55 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full border border-violet-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-violet-700 shadow-sm"
            >
              <Waves className="h-3.5 w-3.5" />
              Mood-Based Shopping Studio
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-5 font-accent text-4xl font-extrabold leading-[1.06] tracking-tight text-vybly-ink sm:text-5xl lg:text-6xl"
            >
              Shop the <span className="text-gradient">feeling</span>, not just the aisle.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-4 max-w-xl text-base text-vybly-muted sm:text-lg leading-relaxed"
            >
              Blend up to three aesthetics, pull palettes from your moodboards, and dress head-to-toe
              in women&apos;s dresses, shoes, bags, and jewelry tailored to your vibe.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="mt-7 flex flex-wrap gap-3"
            >
              <Link to="/outfit" className="btn-primary !px-6 !py-3">
                <Shirt className="h-4 w-4" />
                Build a Whole Outfit
              </Link>
              <Link to="/mixer" className="btn-secondary !px-6 !py-3">
                <Wand2 className="h-4 w-4 text-violet-600" />
                Open Vibe Mixer
              </Link>
            </motion.div>

            {/* Quick mood pills */}
            <div className="mt-8">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-vybly-muted">
                Jump into a mood
              </p>
              <div className="flex flex-wrap gap-2">
                {aesthetics.slice(0, 6).map((aes) => {
                  const isActive = activeBlend.some((b) => b.slug === aes.slug);
                  return (
                    <button
                      key={aes.slug}
                      onClick={() => handleQuickVibe(aes.slug)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        isActive
                          ? 'bg-vybly-ink text-white shadow-sm'
                          : 'bg-white/80 text-vybly-ink border border-white hover:bg-white'
                      }`}
                    >
                      <AestheticIcon slug={aes.slug} className="h-3.5 w-3.5" />
                      {aes.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right visual card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.12, duration: 0.5 }}
            className="relative lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-4xl border border-white/80 bg-white/60 p-3 shadow-glow backdrop-blur-xl">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
                <img
                  src="https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=80"
                  alt="Champagne satin evening dress look"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-vybly-ink/45 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                      Live Blend
                    </span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {activeBlend.map((b) => (
                        <span
                          key={b.slug}
                          className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold capitalize backdrop-blur-md"
                        >
                          {b.slug.replace('-', ' ')} {b.percentage}%
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mini smart cart preview strip */}
              {previewCart && (
                <div className="mt-3 rounded-2xl bg-white/85 p-3.5 border border-violet-100">
                  <div className="flex items-center justify-between text-xs font-bold text-vybly-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <ShoppingBag className="h-3.5 w-3.5 text-violet-600" />
                      Smart Vibe Cart under {formatPrice(previewBudget)}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">
                      {previewCart.averageMatchScore}% match
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <div className="flex -space-x-2">
                      {previewCart.items.slice(0, 5).map((item) => (
                        <img
                          key={item.product_id}
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="h-9 w-9 rounded-full border-2 border-white object-cover shadow-sm"
                        />
                      ))}
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-extrabold text-vybly-ink">
                        {formatPrice(previewCart.total)}
                      </div>
                      <button
                        onClick={() => navigate('/cart')}
                        className="text-[11px] font-bold text-violet-600 hover:underline"
                      >
                        Customize cart →
                      </button>
                    </div>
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
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            to: '/outfit',
            icon: Shirt,
            title: 'Whole Outfit Studio',
            desc: 'Pair dresses or tops & bottoms with shoes, bags & jewelry.',
            tint: 'bg-[#f6eaf0]',
          },
          {
            to: '/mixer',
            icon: Wand2,
            title: 'Vibe Mixer',
            desc: 'Blend up to 3 aesthetics with live percentage sliders.',
            tint: 'bg-[#efeaf5]',
          },
          {
            to: '/moodboards',
            icon: Palette,
            title: 'Moodboard Studio',
            desc: 'Upload inspiration looks and match exact hex palettes.',
            tint: 'bg-[#f6efe6]',
          },
          {
            to: '/swipe',
            icon: GalleryHorizontalEnd,
            title: 'Swipe Discovery',
            desc: 'Train your style deck with love, skip, or more-like-this.',
            tint: 'bg-[#eaf2ef]',
          },
        ].map(({ to, icon: Icon, title, desc, tint }) => (
          <Link
            key={to}
            to={to}
            className="glass-card group rounded-3xl p-5 flex flex-col justify-between"
          >
            <div>
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tint} text-[#453654] shadow-sm`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-vybly-ink group-hover:text-violet-700 transition">
                {title}
              </h3>
              <p className="mt-1 text-sm text-vybly-muted">{desc}</p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-violet-700">
              Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </section>

      {/* Matched For Your Current Vibe */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="chip-soft">
              <Compass className="h-3.5 w-3.5 text-violet-600" />
              Personalized Feed
            </span>
            <h2 className="mt-2 text-2xl font-bold text-vybly-ink sm:text-3xl">
              Top matches for your active blend
            </h2>
          </div>
          <Link to="/explore" className="btn-secondary !py-2">
            Explore full catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadError && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-rose-200 bg-rose-50/90 px-5 py-3.5 text-sm text-rose-700">
            <span>{loadError}</span>
            <button
              onClick={() => setReloadKey((k) => k + 1)}
              className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-rose-700 border border-rose-200 hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Curated Collections Preview */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="chip-soft">
              <Layers className="h-3.5 w-3.5 text-pink-500" />
              Editorial Sets
            </span>
            <h2 className="mt-2 text-2xl font-bold text-vybly-ink sm:text-3xl">
              Curated outfit edits
            </h2>
          </div>
          <Link to="/collections" className="btn-secondary !py-2">
            View all collections <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {collections.map((col) => (
            <Link
              key={col.id}
              to={`/collections/${col.slug}`}
              className="group glass-card overflow-hidden rounded-3xl"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <img
                  src={col.cover_image}
                  alt={col.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    if (col.fallback_image) e.currentTarget.src = col.fallback_image;
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-vybly-ink/60 via-vybly-ink/10 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <div className="text-lg font-bold">{col.title}</div>
                  <div className="text-xs text-white/85">{col.subtitle}</div>
                </div>
              </div>
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-1.5">
                  {(col.palette || []).slice(0, 4).map((hex) => (
                    <span
                      key={hex}
                      className="h-4 w-4 rounded-full border border-white shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <span className="text-xs font-bold text-vybly-ink">
                  {col.productCount} pcs · {formatPrice(col.totalPrice)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
