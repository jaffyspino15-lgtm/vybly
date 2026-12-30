import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, ShoppingBag, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { VyblyMark, VyblyWordmark } from './VyblyLogo.jsx';

const NAV_ITEMS = [
  { to: '/explore', label: 'Shop' },
  { to: '/outfit', label: 'Outfit Studio' },
  { to: '/mixer', label: 'Vibe Mixer' },
  { to: '/swipe', label: 'Discover' },
  { to: '/collections', label: 'Edits' },
];

export default function Navbar() {
  const { user, cart, favoriteIds, setAuthModalOpen } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-vybly-border bg-vybly-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center transition-opacity hover:opacity-80"
          aria-label="VYBLY Home"
        >
          <VyblyWordmark markClassName="h-7 w-7 text-vybly-text" size="md" />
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
                    ? 'font-medium text-vybly-primary after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-vybly-primary'
                    : 'font-normal text-vybly-muted hover:text-vybly-text'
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
            className="relative flex h-9 w-9 items-center justify-center text-vybly-text transition-colors hover:text-vybly-primary"
            aria-label="Favorites"
            title="Favorites"
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.6} />
            {favoriteIds.size > 0 && (
              <span className="absolute right-0 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-vybly-primary px-1 text-[10px] font-medium text-vybly-bg">
                {favoriteIds.size}
              </span>
            )}
          </button>

          <Link
            to="/cart"
            className="relative flex items-center gap-1.5 rounded-[2px] border border-vybly-border bg-vybly-card px-3 py-1.5 text-[12px] tracking-[0.06em] uppercase text-vybly-text transition-colors hover:bg-vybly-accent"
            aria-label="Shopping Bag"
          >
            <ShoppingBag className="h-[16px] w-[16px] text-vybly-primary" strokeWidth={1.6} />
            <span className="hidden sm:inline">Bag</span>
            <span className="font-medium text-vybly-primary">({cart.itemCount || 0})</span>
          </Link>

          {user ? (
            <Link
              to="/profile"
              className="hidden sm:inline-flex items-center gap-2 border-l border-vybly-border pl-4 text-[12px] text-vybly-text transition-colors hover:text-vybly-primary"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-vybly-border bg-vybly-accent text-[11px] font-medium text-vybly-text">
                {(user.display_name || user.email || 'V')[0].toUpperCase()}
              </span>
              <span className="max-w-[96px] truncate">{user.display_name}</span>
            </Link>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="hidden sm:inline-flex btn-primary px-4 py-2 text-[11px] uppercase tracking-[0.1em]"
            >
              <User className="h-3.5 w-3.5" strokeWidth={1.6} />
              Sign in
            </button>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="flex lg:hidden h-9 w-9 items-center justify-center text-vybly-text"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" strokeWidth={1.6} /> : <Menu className="h-5 w-5" strokeWidth={1.6} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-vybly-border bg-vybly-card px-5 py-6 lg:hidden">
          <div className="mb-4 flex items-center gap-2 border-b border-vybly-border pb-3 text-[11px] uppercase tracking-[0.16em] text-vybly-muted">
            <VyblyMark className="h-5 w-5 text-vybly-text" />
            Menu
          </div>
          <nav className="flex flex-col space-y-1">
            {NAV_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `py-2.5 text-[16px] font-display transition-colors ${
                    isActive
                      ? 'text-vybly-primary italic font-medium'
                      : 'text-vybly-text hover:text-vybly-primary'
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
                className="flex items-center gap-2 text-sm text-vybly-text"
              >
                <User className="h-4 w-4 text-vybly-primary" strokeWidth={1.6} />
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
