import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, ShoppingBag, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { VyblyMark, VyblyWordmark } from './VyblyLogo.jsx';

const NAV_ITEMS = [
  { to: '/explore', label: 'Shop' },
  { to: '/outfit', label: 'Outfit Studio' },
  { to: '/mixer', label: 'Vibe Mixer' },
  { to: '/moodboards', label: 'Moodboards' },
  { to: '/swipe', label: 'Discover' },
  { to: '/collections', label: 'Edits' },
];

export default function Navbar() {
  const { user, cart, favoriteIds, setAuthModalOpen } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-vybly-border bg-vybly-ivory/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="group flex items-center transition-opacity hover:opacity-80"
          aria-label="VYBLY Home"
        >
          <VyblyWordmark markClassName="h-7 w-7 text-vybly-ink" size="md" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative py-1 text-[12px] tracking-[0.1em] uppercase transition-colors ${
                  isActive
                    ? 'font-medium text-vybly-ink after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1px] after:bg-vybly-ink'
                    : 'font-normal text-vybly-muted hover:text-vybly-ink'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={() => navigate('/profile?tab=favorites')}
            className="relative flex h-9 w-9 items-center justify-center text-vybly-ink transition-colors hover:text-vybly-plum"
            aria-label="Favorites"
            title="Favorites"
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} />
            {favoriteIds.size > 0 && (
              <span className="absolute right-0.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-vybly-plum px-1 text-[10px] font-medium text-vybly-ivory">
                {favoriteIds.size}
              </span>
            )}
          </button>

          <Link
            to="/cart"
            className="relative flex items-center gap-1.5 text-[12px] tracking-[0.06em] uppercase text-vybly-ink transition-colors hover:text-vybly-plum"
            aria-label="Shopping Bag"
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
            <span className="hidden sm:inline">Bag</span>
            <span className="text-[11px] text-vybly-muted">({cart.itemCount || 0})</span>
          </Link>

          {user ? (
            <Link
              to="/profile"
              className="hidden sm:inline-flex items-center gap-2 border-l border-vybly-border pl-4 text-[12px] tracking-[0.04em] text-vybly-ink transition-colors hover:text-vybly-plum"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-vybly-blush text-[11px] font-medium text-vybly-plum">
                {(user.display_name || user.email || 'V')[0].toUpperCase()}
              </span>
              <span className="max-w-[96px] truncate">{user.display_name}</span>
            </Link>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 border-l border-vybly-border pl-4 text-[12px] tracking-[0.08em] uppercase text-vybly-ink transition-colors hover:text-vybly-plum"
            >
              <User className="h-4 w-4" strokeWidth={1.5} />
              Sign in
            </button>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="flex lg:hidden h-9 w-9 items-center justify-center text-vybly-ink"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-vybly-border bg-vybly-cream px-5 py-6 lg:hidden">
          <div className="mb-5 flex items-center justify-between border-b border-vybly-border pb-4">
            <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-vybly-muted">
              <VyblyMark className="h-5 w-5 text-vybly-ink" />
              Navigation
            </span>
          </div>
          <nav className="flex flex-col space-y-1">
            {NAV_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `py-2.5 text-[15px] font-display transition-colors ${
                    isActive
                      ? 'text-vybly-plum italic font-medium'
                      : 'text-vybly-ink hover:text-vybly-plum'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-5 border-t border-vybly-border pt-4">
            {user ? (
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 text-sm text-vybly-ink"
              >
                <User className="h-4 w-4" strokeWidth={1.5} />
                {user.display_name || 'Account'}
              </Link>
            ) : (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setAuthModalOpen(true);
                }}
                className="btn-primary w-full"
              >
                Sign in / Create account
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
