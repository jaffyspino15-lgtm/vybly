import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, LogOut, PackageCheck, Palette, Play, Save, User, Wand2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';
import ProductCard from '../components/ProductCard.jsx';

export default function ProfilePage() {
  const {
    user,
    setUser,
    activeGradient,
    setAuthModalOpen,
    logout,
    setActiveBlend,
    showToast,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'favorites';

  const [favorites, setFavorites] = useState([]);
  const [blends, setBlends] = useState([]);
  const [moodboards, setMoodboards] = useState([]);
  const [orders, setOrders] = useState([]);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [preferredBudget, setPreferredBudget] = useState(12000);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.display_name || '');
    setBio(user.bio || '');
    setPreferredBudget(user.preferred_budget || 12000);

    Promise.all([api.getFavorites(), api.getVibeBlends(), api.getMoodboards(), api.getOrders()])
      .then(([favRes, blendRes, mbRes, ordRes]) => {
        setFavorites(favRes.favorites || []);
        setBlends(blendRes.blends || []);
        setMoodboards(mbRes.moodboards || []);
        setOrders(ordRes.orders || []);
      })
      .catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { user: updated } = await api.updateProfile({
        display_name: displayName,
        bio,
        preferred_budget: Number(preferredBudget),
      });
      setUser(updated);
      showToast('Profile saved');
    } catch (err) {
      showToast(err.message || 'Could not update profile', 'info');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl shadow-glow"
          style={{ background: activeGradient }}
        >
          <User className="h-7 w-7 text-vybly-ink" />
        </div>
        <h1 className="mt-5 text-3xl font-bold text-vybly-ink">Your VYBLY Space</h1>
        <p className="mt-2 text-sm text-vybly-muted">
          Sign in to access saved favorites, custom vibe blends, moodboards, and your Smart Vibe Cart.
        </p>
        <button onClick={() => setAuthModalOpen(true)} className="btn-primary mt-6 px-8 py-3">
          Sign in / Try Demo Account
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header Card */}
      <div className="rounded-4xl glass-panel p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-3xl text-2xl font-extrabold text-vybly-ink shadow-md"
            style={{ background: activeGradient }}
          >
            {(user.display_name || user.email || 'V')[0].toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-vybly-ink">{user.display_name}</h1>
            <p className="text-sm text-vybly-muted">{user.email}</p>
            {user.bio && <p className="mt-1 text-xs text-vybly-muted max-w-md">{user.bio}</p>}
          </div>
        </div>

        <button onClick={logout} className="btn-secondary !py-2">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { key: 'favorites', label: `Favorites (${favorites.length})`, icon: Heart },
          { key: 'orders', label: `Orders (${orders.length})`, icon: PackageCheck },
          { key: 'blends', label: `Vibe Blends (${blends.length})`, icon: Wand2 },
          { key: 'moodboards', label: `Moodboards (${moodboards.length})`, icon: Palette },
          { key: 'settings', label: 'Settings', icon: User },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setSearchParams({ tab: key })}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition ${
              tab === key
                ? 'bg-vybly-ink text-white shadow-sm'
                : 'bg-white/75 text-vybly-ink hover:bg-white'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'favorites' &&
          (favorites.length === 0 ? (
            <div className="rounded-3xl glass-panel p-10 text-center">
              <Heart className="mx-auto h-9 w-9 text-pink-400" />
              <p className="mt-2 text-sm font-semibold text-vybly-ink">No favorites saved yet</p>
              <Link to="/explore" className="btn-primary mt-4">
                Discover products
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {favorites.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ))}

        {tab === 'orders' &&
          (orders.length === 0 ? (
            <div className="rounded-3xl glass-panel p-10 text-center">
              <PackageCheck className="mx-auto h-9 w-9 text-[#8c739e]" />
              <p className="mt-2 text-sm font-semibold text-[#261f30]">No orders placed yet</p>
              <Link to="/outfit" className="btn-primary mt-4">
                Build an Outfit
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div key={ord.id} className="rounded-3xl glass-panel p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-extrabold text-[#261f30]">{ord.order_number}</span>
                      <span className="ml-2 text-xs text-[#6f627d]">
                        {new Date(ord.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="chip-soft uppercase">{ord.status}</span>
                      <span className="text-base font-extrabold text-[#261f30]">{formatPrice(ord.total)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(ord.items || []).map((it) => (
                      <div key={it.id} className="flex items-center gap-2 rounded-2xl bg-[#f8f3f8] p-2 pr-3 border border-[#ebe0ed]">
                        <img src={it.product_image} alt={it.product_name} className="h-10 w-10 rounded-lg object-cover" />
                        <div className="text-xs">
                          <div className="font-bold text-[#261f30]">{it.product_name}</div>
                          <div className="text-[#6f627d]">Qty {it.quantity} · {formatPrice(it.unit_price)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-[#6f627d]">
                    Deliver to: {ord.shipping_address}, {ord.shipping_city}, {ord.shipping_state} – {ord.shipping_pincode} · Est. {ord.estimated_delivery}
                  </div>
                </div>
              ))}
            </div>
          ))}

        {tab === 'blends' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {blends.map((vb) => (
              <div key={vb.id} className="glass-card rounded-3xl p-4">
                <div
                  className="h-20 rounded-2xl"
                  style={{ background: vb.accent_gradient }}
                />
                <h3 className="mt-3 text-base font-bold text-vybly-ink">{vb.name}</h3>
                <p className="mt-1 text-xs text-vybly-muted capitalize">
                  {(vb.blend || []).map((b) => `${b.slug.replace('-', ' ')} ${b.percentage}%`).join(' · ')}
                </p>
                <button
                  onClick={() => {
                    setActiveBlend(vb.blend);
                    showToast(`Activated "${vb.name}"`);
                  }}
                  className="btn-secondary mt-3 w-full !py-2 !text-xs"
                >
                  <Play className="h-3.5 w-3.5" /> Activate Blend
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'moodboards' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {moodboards.map((mb) => (
              <Link key={mb.id} to="/moodboards" className="glass-card rounded-3xl p-4">
                <div className="flex gap-1.5">
                  {(mb.palette || []).map((hex) => (
                    <div
                      key={hex}
                      className="h-14 flex-1 rounded-xl border border-white"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <h3 className="mt-3 text-base font-bold text-vybly-ink">{mb.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-vybly-muted">
                  {mb.description || `${(mb.cards || []).length} inspiration cards`}
                </p>
              </Link>
            ))}
          </div>
        )}

        {tab === 'settings' && (
          <form onSubmit={handleSaveProfile} className="max-w-lg rounded-3xl glass-panel p-6 space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="input-soft mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
                Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="input-soft mt-1 resize-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-vybly-muted">
                Preferred Budget (₹)
              </label>
              <input
                type="number"
                min={1000}
                max={200000}
                step={500}
                value={preferredBudget}
                onChange={(e) => setPreferredBudget(e.target.value)}
                className="input-soft mt-1"
              />
            </div>
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
