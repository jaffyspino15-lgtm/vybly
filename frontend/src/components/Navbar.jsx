import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  GalleryHorizontalEnd,
  Heart,
  Layers,
  Menu,
  Palette,
  Shirt,
  ShoppingBag,
  User,
  Wand2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import VyblyLogo from './VyblyLogo.jsx';

const NAV_ITEMS = [
  { to: '/explore', label: 'Shop', icon: Compass },
  { to: '/outfit', label: 'Outfit', icon: Shirt },
  { to: '/mixer', label: 'Mixer', icon: Wand2 },
  { to: '/moodboards', label: 'Boards', icon: Palette },
  { to: '/swipe', label: 'Swipe', icon: GalleryHorizontalEnd },
  { to: '/collections', label: 'Edits', icon: Layers },
];

export default function Navbar() {
  const { user, cart, favoriteIds, activeGradient, setAuthModalOpen, mode } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between rounded-full glass-panel px-4 py-2.5 sm:px-5">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#e7d9e9] bg-[#f4ebf5] shadow-sm transition-transform duration-300 group-hover:scale-105"
          >
            <VyblyLogo className="h-6 w-6 text-[#5d476e]" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-accent text-lg font-extrabold tracking-tight text-vybly-ink">
              VYBLY
            </span>
            <span className="text-[10px] font-semibold tracking-wider text-vybly-muted uppercase">
              {mode === 'supabase'
                ? 'Cloud Live'
                : mode === 'connecting'
                  ? 'Connecting...'
                  : mode === 'offline'
                    ? 'Offline'
                    : 'Demo Mode'}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1 rounded-full bg-white/50 p-1 border border-white/70">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-vybly-ink text-white shadow-sm'
                    : 'text-vybly-muted hover:text-vybly-ink hover:bg-white/80'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => navigate('/profile?tab=favorites')}
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/75 border border-white hover:bg-white transition text-vybly-ink"
            aria-label="Favorites"
            title="Favorites"
          >
            <Heart className="h-4 w-4" />
            {favoriteIds.size > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
                {favoriteIds.size}
              </span>
            )}
          </button>

          <Link
            to="/cart"
            className="relative flex items-center gap-1.5 rounded-full bg-white/85 border border-violet-200/80 px-3 py-1.5 text-sm font-semibold text-vybly-ink hover:bg-white transition"
            aria-label="Smart Vibe Cart"
          >
            <ShoppingBag className="h-4 w-4 text-violet-600" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#6b537e] px-1.5 text-[11px] font-bold text-white">
              {cart.itemCount || 0}
            </span>
          </Link>

          {user ? (
            <Link
              to="/profile"
              className="hidden sm:flex items-center gap-2 rounded-full bg-white/80 border border-white px-2.5 py-1.5 hover:bg-white transition"
            >
              <div
                className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-vybly-ink"
                style={{ background: activeGradient }}
              >
                {(user.display_name || user.email || 'V')[0].toUpperCase()}
              </div>
              <span className="max-w-[96px] truncate text-xs font-semibold text-vybly-ink">
                {user.display_name}
              </span>
            </Link>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="hidden sm:inline-flex btn-primary !py-2 !px-4 !text-xs"
            >
              <User className="h-3.5 w-3.5" />
              Sign in
            </button>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full bg-white/80 border border-white text-vybly-ink"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-7xl rounded-3xl glass-panel p-3 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-vybly-ink text-white'
                      : 'bg-white/60 text-vybly-ink hover:bg-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
            {user ? (
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-2xl bg-white/60 px-3.5 py-2.5 text-sm font-semibold text-vybly-ink"
              >
                <User className="h-4 w-4" />
                Profile
              </Link>
            ) : (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setAuthModalOpen(true);
                }}
                className="col-span-2 btn-primary mt-1"
              >
                <User className="h-4 w-4" />
                Sign in / Try Demo
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
