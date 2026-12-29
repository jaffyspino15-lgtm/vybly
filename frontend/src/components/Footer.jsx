import React from 'react';
import { Link } from 'react-router-dom';
import { Orbit } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function Footer() {
  const { activeGradient, mode } = useApp();
  return (
    <footer className="mt-20 border-t border-white/70 bg-white/40 backdrop-blur-md">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-2xl shadow-sm"
              style={{ background: activeGradient }}
            >
              <Orbit className="h-4 w-4 text-vybly-ink" />
            </div>
            <span className="font-accent text-xl font-extrabold text-vybly-ink">VYBLY</span>
          </Link>
          <p className="mt-3 max-w-md text-sm text-vybly-muted leading-relaxed">
            Shop the feeling. Discover women&apos;s dresses, shoes, bags, and jewelry by vibe — then
            assemble complete head-to-toe outfits tuned to your aesthetic and budget.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/75 border border-violet-100 px-3 py-1 text-xs font-semibold text-vybly-muted">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Running in {mode === 'supabase' ? 'Supabase PostgreSQL mode' : 'Local Demo Mode (auto-seeded)'}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold text-vybly-ink">Discover</h4>
          <ul className="mt-3 space-y-2 text-sm text-vybly-muted">
            <li><Link to="/explore" className="hover:text-vybly-ink transition">Shop Dresses &amp; More</Link></li>
            <li><Link to="/outfit" className="hover:text-vybly-ink transition">Whole Outfit Studio</Link></li>
            <li><Link to="/mixer" className="hover:text-vybly-ink transition">Vibe Mixer</Link></li>
            <li><Link to="/moodboards" className="hover:text-vybly-ink transition">Moodboard Studio</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold text-vybly-ink">Your Space</h4>
          <ul className="mt-3 space-y-2 text-sm text-vybly-muted">
            <li><Link to="/collections" className="hover:text-vybly-ink transition">Curated Collections</Link></li>
            <li><Link to="/cart" className="hover:text-vybly-ink transition">Smart Vibe Cart</Link></li>
            <li><Link to="/profile" className="hover:text-vybly-ink transition">Profile & Saved Blends</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/60 py-4 text-center text-xs text-vybly-muted">
        © {new Date().getFullYear()} VYBLY — Built with calm gradients & smart curation.
      </div>
    </footer>
  );
}
