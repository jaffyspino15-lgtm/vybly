import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { VyblyWordmark } from './VyblyLogo.jsx';

export default function Footer() {
  const { mode } = useApp();

  return (
    <footer className="mt-24 border-t border-vybly-border bg-vybly-cream">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link to="/" aria-label="VYBLY Home">
            <VyblyWordmark markClassName="h-7 w-7 text-vybly-ink" size="md" showTagline />
          </Link>
          <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-vybly-muted">
            Contemporary women&apos;s dresses, shoes, handbags, and fine jewelry — thoughtfully
            curated by mood, silhouette, and palette.
          </p>
          <div className="mt-6 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-vybly-muted">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                mode === 'offline'
                  ? 'bg-rose-400'
                  : mode === 'connecting'
                    ? 'bg-amber-400'
                    : 'bg-vybly-plum'
              }`}
            />
            {mode === 'supabase'
              ? 'Live Cloud Catalog'
              : mode === 'connecting'
                ? 'Connecting to Studio'
                : mode === 'offline'
                  ? 'Catalog Offline'
                  : 'Studio Preview Mode'}
          </div>
        </div>

        <div className="md:col-span-2">
          <h4 className="editorial-kicker">Shop</h4>
          <ul className="mt-4 space-y-2.5 text-[13px] text-vybly-muted">
            <li><Link to="/explore?category=dresses" className="hover:text-vybly-ink transition-colors">Dresses</Link></li>
            <li><Link to="/explore?category=shoes" className="hover:text-vybly-ink transition-colors">Shoes</Link></li>
            <li><Link to="/explore?category=bags" className="hover:text-vybly-ink transition-colors">Bags</Link></li>
            <li><Link to="/explore?category=jewelry" className="hover:text-vybly-ink transition-colors">Jewelry</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h4 className="editorial-kicker">Experience</h4>
          <ul className="mt-4 space-y-2.5 text-[13px] text-vybly-muted">
            <li><Link to="/outfit" className="hover:text-vybly-ink transition-colors">Whole Outfit Studio</Link></li>
            <li><Link to="/mixer" className="hover:text-vybly-ink transition-colors">Vibe Mixer</Link></li>
            <li><Link to="/moodboards" className="hover:text-vybly-ink transition-colors">Moodboards</Link></li>
            <li><Link to="/swipe" className="hover:text-vybly-ink transition-colors">Style Discovery</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <h4 className="editorial-kicker">Client Care</h4>
          <ul className="mt-4 space-y-2.5 text-[13px] text-vybly-muted">
            <li><Link to="/collections" className="hover:text-vybly-ink transition-colors">Seasonal Edits</Link></li>
            <li><Link to="/cart" className="hover:text-vybly-ink transition-colors">Shopping Bag</Link></li>
            <li><Link to="/profile" className="hover:text-vybly-ink transition-colors">Account &amp; Orders</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-vybly-border py-5 text-center text-[11px] tracking-[0.12em] uppercase text-vybly-subtle">
        © {new Date().getFullYear()} VYBLY. All rights reserved.
      </div>
    </footer>
  );
}
