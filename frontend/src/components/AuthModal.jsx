import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Mail, Orbit, User, UserCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, login, signup, loginDemo, mode, activeGradient } = useApp();
  const [tab, setTab] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (tab === 'login') await login(email, password);
      else await signup(email, password, displayName);
      setEmail('');
      setPassword('');
      setDisplayName('');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginDemo();
    } catch (err) {
      setError(err.message || 'Unable to sign into demo account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-vybly-ink/35 p-4 backdrop-blur-sm"
          onClick={() => setAuthModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-4xl glass-panel bg-white/90 p-6 sm:p-8"
          >
            <button
              onClick={() => setAuthModalOpen(false)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-vybly-muted hover:text-vybly-ink"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-6 text-center">
              <div
                className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl shadow-md"
                style={{ background: activeGradient }}
              >
                <Orbit className="h-5 w-5 text-vybly-ink" />
              </div>
              <h2 className="text-2xl font-bold text-vybly-ink">
                {tab === 'login' ? 'Welcome back' : 'Create your vibe space'}
              </h2>
              <p className="mt-1 text-sm text-vybly-muted">
                Save blends, moodboards, favorites, and your Smart Vibe Cart.
              </p>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-violet-100/60 p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError('');
                }}
                className={`rounded-full py-2 text-xs font-bold transition ${
                  tab === 'login' ? 'bg-white text-vybly-ink shadow-sm' : 'text-vybly-muted'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setError('');
                }}
                className={`rounded-full py-2 text-xs font-bold transition ${
                  tab === 'signup' ? 'bg-white text-vybly-ink shadow-sm' : 'text-vybly-muted'
                }`}
              >
                Create account
              </button>
            </div>

            {mode !== 'supabase' && (
              <div className="mb-5">
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={submitting}
                  className="w-full rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 via-pink-50 to-sky-50 px-4 py-3 text-sm font-bold text-vybly-ink hover:shadow-md transition flex items-center justify-center gap-2"
                >
                  <UserCheck className="h-4 w-4 text-violet-600" />
                  Try Demo Account (Aria Vibe)
                </button>
                <p className="mt-1.5 text-center text-[11px] text-vybly-muted">
                  Includes pre-saved blends, moodboards &amp; sample cart items
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {tab === 'signup' && (
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" />
                  <input
                    type="text"
                    placeholder="Display name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="input-soft pl-10"
                    required
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" />
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-soft pl-10"
                  required
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" />
                <input
                  type="password"
                  placeholder="Password (min. 6 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-soft pl-10"
                  minLength={6}
                  required
                />
              </div>

              {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-600">
                  {error}
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3 mt-2">
                {submitting
                  ? 'Just a second...'
                  : tab === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
