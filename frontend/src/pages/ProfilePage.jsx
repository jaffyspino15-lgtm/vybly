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
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-vybly-border bg-vybly-blush">
          <User className="h-6 w-6 text-vybly-plum" strokeWidth={1.5} />
        </div>
        <h1 className="mt-6 font-display text-4xl font-normal text-vybly-ink">Your Account</h1>
        <p className="mt-2 text-[13px] text-vybly-muted">
          Sign in to access saved favorites, order history, custom mood blends, and moodboards.
        </p>
        <button onClick={() => setAuthModalOpen(true)} className="btn-primary mt-7 px-8 py-3">
          Sign in / Create Account
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-6 border border-vybly-border bg-vybly-cream p-7 sm:p-9">
        <div className="flex items-center gap-5">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full border border-vybly-border font-display text-2xl text-vybly-ink"
            style={{ background: activeGradient }}
          >
            {(user.display_name || user.email || 'V')[0].toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-3xl font-normal text-vybly-ink">
              {user.display_name}
            </h1>
            <p className="text-[13px] text-vybly-muted">{user.email}</p>
            {user.bio && <p className="mt-1 max-w-md text-[12px] text-vybly-subtle">{user.bio}</p>}
          </div>
        </div>

        <button onClick={logout} className="btn-secondary">
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} /> Sign out
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-6 border-b border-vybly-border">
        {[
          { key: 'favorites', label: `Favorites (${favorites.length})`, icon: Heart },
          { key: 'orders', label: `Orders (${orders.length})`, icon: PackageCheck },
          { key: 'blends', label: `Blends (${blends.length})`, icon: Wand2 },
          { key: 'moodboards', label: `Moodboards (${moodboards.length})`, icon: Palette },
          { key: 'settings', label: 'Settings', icon: User },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setSearchParams({ tab: key })}
            className={`inline-flex items-center gap-2 pb-3 text-[12px] uppercase tracking-[0.12em] transition-colors ${
              tab === key
                ? 'border-b border-vybly-ink font-medium text-vybly-ink'
                : 'text-vybly-muted hover:text-vybly-ink'
            }`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.5} /> {label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'favorites' &&
          (favorites.length === 0 ? (
            <div className="border border-vybly-border bg-vybly-cream p-12 text-center">
              <Heart className="mx-auto h-7 w-7 text-vybly-subtle" strokeWidth={1.5} />
              <p className="mt-3 font-display text-2xl text-vybly-ink">No saved favorites yet</p>
              <Link to="/explore" className="btn-primary mt-5">
                Explore Collection
              </Link>
            </div>
          ) : (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {favorites.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ))}

        {tab === 'orders' &&
          (orders.length === 0 ? (
            <div className="border border-vybly-border bg-vybly-cream p-12 text-center">
              <PackageCheck className="mx-auto h-7 w-7 text-vybly-subtle" strokeWidth={1.5} />
              <p className="mt-3 font-display text-2xl text-vybly-ink">No orders yet</p>
              <Link to="/explore" className="btn-primary mt-5">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div key={ord.id} className="border border-vybly-border bg-vybly-cream p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-vybly-border pb-3">
                    <div>
                      <span className="text-[13px] font-medium text-vybly-ink">
                        {ord.order_number}
                      </span>
                      <span className="ml-3 text-[12px] text-vybly-muted">
                        {new Date(ord.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="chip-soft">{ord.status}</span>
                      <span className="font-display text-xl text-vybly-ink">
                        {formatPrice(ord.total)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {(ord.items || []).map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center gap-3 border border-vybly-border bg-vybly-ivory p-2 pr-4"
                      >
                        <img
                          src={it.product_image}
                          alt={it.product_name}
                          className="h-12 w-10 object-cover bg-vybly-blush/40"
                        />
                        <div className="text-[12px]">
                          <div className="font-medium text-vybly-ink">{it.product_name}</div>
                          <div className="text-vybly-muted">
                            Qty {it.quantity} · {formatPrice(it.unit_price)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[12px] text-vybly-subtle">
                    Deliver to: {ord.shipping_address}, {ord.shipping_city}, {ord.shipping_state} –{' '}
                    {ord.shipping_pincode} · Est. {ord.estimated_delivery}
                  </div>
                </div>
              ))}
            </div>
          ))}

        {tab === 'blends' &&
          (blends.length === 0 ? (
            <div className="border border-vybly-border bg-vybly-cream p-12 text-center">
              <p className="font-display text-2xl text-vybly-ink">No saved blends yet</p>
              <Link to="/mixer" className="btn-primary mt-5">
                Open Vibe Mixer
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {blends.map((vb) => (
                <div key={vb.id} className="border border-vybly-border bg-vybly-cream p-5">
                  <div
                    className="h-16 border border-vybly-border"
                    style={{ background: vb.accent_gradient }}
                  />
                  <h3 className="mt-4 font-display text-2xl font-normal text-vybly-ink">
                    {vb.name}
                  </h3>
                  <p className="mt-1 text-[12px] text-vybly-muted capitalize">
                    {(vb.blend || [])
                      .map((b) => `${b.slug.replace('-', ' ')} ${b.percentage}%`)
                      .join(' · ')}
                  </p>
                  <button
                    onClick={() => {
                      setActiveBlend(vb.blend);
                      showToast(`Activated "${vb.name}"`);
                    }}
                    className="btn-secondary mt-4 w-full"
                  >
                    <Play className="h-3.5 w-3.5" /> Activate
                  </button>
                </div>
              ))}
            </div>
          ))}

        {tab === 'moodboards' &&
          (moodboards.length === 0 ? (
            <div className="border border-vybly-border bg-vybly-cream p-12 text-center">
              <p className="font-display text-2xl text-vybly-ink">No saved moodboards yet</p>
              <Link to="/moodboards" className="btn-primary mt-5">
                Create Moodboard
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {moodboards.map((mb) => (
                <Link
                  key={mb.id}
                  to="/moodboards"
                  className="block border border-vybly-border bg-vybly-cream p-5 hover:border-vybly-plum transition-colors"
                >
                  <div className="flex gap-1.5">
                    {(mb.palette || []).map((hex) => (
                      <div
                        key={hex}
                        className="h-12 flex-1 border border-vybly-border/60"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-normal text-vybly-ink">
                    {mb.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[12px] text-vybly-muted">
                    {mb.description || `${(mb.cards || []).length} references`}
                  </p>
                </Link>
              ))}
            </div>
          ))}

        {tab === 'settings' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-lg border border-vybly-border bg-vybly-cream p-7 space-y-5"
          >
            <div>
              <label className="editorial-kicker">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="input-soft mt-1.5"
              />
            </div>
            <div>
              <label className="editorial-kicker">Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="input-soft mt-1.5 resize-none"
              />
            </div>
            <div>
              <label className="editorial-kicker">Preferred Budget (₹)</label>
              <input
                type="number"
                min={1000}
                max={200000}
                step={500}
                value={preferredBudget}
                onChange={(e) => setPreferredBudget(e.target.value)}
                className="input-soft mt-1.5"
              />
            </div>
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
