import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Mail, User, UserCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { VyblyMark } from './VyblyLogo.jsx';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, login, signup, loginDemo, mode } = useApp();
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-vybly-text/45 p-4 backdrop-blur-[2px]"
          onClick={() => setAuthModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md border border-vybly-border bg-vybly-card p-7 sm:p-9 shadow-xl"
          >
            <button
              onClick={() => setAuthModalOpen(false)}
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center text-vybly-muted hover:text-vybly-text transition-colors"
              aria-label="Close"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <div className="mb-7 text-center">
              <div className="mx-auto mb-3 flex justify-center">
                <VyblyMark className="h-9 w-9 text-vybly-text" />
              </div>
              <h2 className="font-display text-3xl font-medium text-vybly-text">
                {tab === 'login' ? 'Welcome back' : 'Create an account'}
              </h2>
              <p className="mt-1.5 text-[13px] text-vybly-muted">
                Save your favorites, custom style blends, outfits, and orders.
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 border-b border-vybly-border">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError('');
                }}
                className={`pb-2.5 text-[12px] uppercase tracking-[0.12em] transition-colors ${
                  tab === 'login'
                    ? 'border-b-2 border-vybly-primary font-medium text-vybly-primary'
                    : 'text-vybly-muted hover:text-vybly-text'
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
                className={`pb-2.5 text-[12px] uppercase tracking-[0.12em] transition-colors ${
                  tab === 'signup'
                    ? 'border-b-2 border-vybly-primary font-medium text-vybly-primary'
                    : 'text-vybly-muted hover:text-vybly-text'
                }`}
              >
                Create account
              </button>
            </div>

            {mode === 'local-demo' && (
              <div className="mb-5">
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={submitting}
                  className="btn-secondary w-full"
                >
                  <UserCheck className="h-4 w-4 text-vybly-primary" strokeWidth={1.6} />
                  Continue with Demo Account
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {tab === 'signup' && (
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" strokeWidth={1.6} />
                  <input
                    type="text"
                    placeholder="Full name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="input-soft pl-10"
                    required
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" strokeWidth={1.6} />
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
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-vybly-muted" strokeWidth={1.6} />
                <input
                  type="password"
                  placeholder="Password (min. 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-soft pl-10"
                  minLength={6}
                  required
                />
              </div>

              {error && (
                <div className="border border-rose-300 bg-vybly-bg px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3">
                {submitting
                  ? 'Please wait...'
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
