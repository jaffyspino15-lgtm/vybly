import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { VyblyWordmark } from './VyblyLogo.jsx';

export default function Footer() {
  const { mode } = useApp();

  return (
    <footer className="mt-20 border-t border-vybly-border bg-vybly-card">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link to="/" aria-label="VYBLY Home">
            <VyblyWordmark markClassName="h-7 w-7 text-vybly-text" size="md" showTagline />
          </Link>
          <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-vybly-muted">
            Contemporary women&apos;s dresses, shoes, handbags, and fine jewelry — effortlessly
            styled by mood, silhouette, and budget.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-[2px] border border-vybly-border bg-vybly-accent px-3 py-1 text-[10px] uppercase tracking-[0.14em] text-vybly-text">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                mode === 'offline'
                  ? 'bg-rose-500'
                  : mode === 'connecting'
                    ? 'bg-amber-500'
                    : 'bg-vybly-primary'
              }`}
            />
            {mode === 'supabase'
              ? 'Live Cloud Catalog'
              : mode === 'connecting'
                ? 'Connecting'
                : mode === 'offline'
                  ? 'Offline'
                  : 'Preview Mode'}
          </div>
        </div>

        <div className="md:col-span-2">
          <h4 className="editorial-kicker">Shop</h4>
          <ul className="mt-4 space-y-2.5 text-[13px] text-vybly-muted">
            <li><Link to="/explore?category=dresses" className="hover:text-vybly-primary transition-colors">Dresses</Link></li>
            <li><Link to="/explore?category=shoes" className="hover:text-vybly-primary transition-colors">Shoes</Link></li>
            <li><Link to="/explore?category=bags" className="hover:text-vybly-primary transition-colors">Bags</Link></li>
            <li><Link to="/explore?category=jewelry" className="hover:text-vybly-primary transition-colors">Jewelry</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h4 className="editorial-kicker">Styling Tools</h4>
          <ul className="mt-4 space-y-2.5 text-[13px] text-vybly-muted">
            <li><Link to="/outfit" className="hover:text-vybly-primary transition-colors">Outfit Studio</Link></li>
            <li><Link to="/mixer" className="hover:text-vybly-primary transition-colors">Vibe Mixer</Link></li>
            <li><Link to="/swipe" className="hover:text-vybly-primary transition-colors">Style Discovery</Link></li>
            <li><Link to="/collections" className="hover:text-vybly-primary transition-colors">Seasonal Edits</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <h4 className="editorial-kicker">Account</h4>
          <ul className="mt-4 space-y-2.5 text-[13px] text-vybly-muted">
            <li><Link to="/cart" className="hover:text-vybly-primary transition-colors">Smart Bag</Link></li>
            <li><Link to="/profile?tab=favorites" className="hover:text-vybly-primary transition-colors">Favorites</Link></li>
            <li><Link to="/profile?tab=orders" className="hover:text-vybly-primary transition-colors">Orders</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-vybly-border py-4 text-center text-[11px] tracking-[0.12em] uppercase text-vybly-muted">
        © {new Date().getFullYear()} VYBLY. All rights reserved.
      </div>
    </footer>
  );
}
