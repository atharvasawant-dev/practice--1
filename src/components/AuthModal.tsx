import React, { useState } from 'react';
import { ShieldCheck, Store, User, X } from 'lucide-react';
import { SAMPLE_ACCOUNTS } from '../data/seedData';
import type { UserAccount } from '../types/dropquest';

interface AuthModalProps {
  currentUser: UserAccount | null;
  reason?: string;
  onSignIn: (user: UserAccount) => void;
  onSignOut: () => void;
  onClose: () => void;
}

export function AuthModal({ currentUser, reason, onSignIn, onSignOut, onClose }: AuthModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handlePlayerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Enter at least 2 characters for your preview player name.');
      return;
    }
    setError('');
    onSignIn({
      id: `user-custom-${trimmed.toLowerCase().replace(/[^a-z0-9]/g, '') || 'guest'}`,
      name: trimmed,
      email: `${trimmed.toLowerCase().replace(/\s+/g, '.')}@preview.dropquest.local`,
      role: 'player',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030916]/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="dq-glass-strong dq-animate-in w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] max-h-[90dvh] dq-scroll">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h2 id="auth-modal-title" className="font-pixel text-base text-white">
              Prototype sign-in
            </h2>
            <p className="text-xs text-sky-200/80 mt-1">
              Simulated local accounts only. No password, email, or external login is sent.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {reason && (
          <div className="mb-4 rounded-xl bg-amber-400/12 border border-amber-300/30 px-3 py-2 text-xs text-amber-100">
            {reason}
          </div>
        )}

        <div className="space-y-2 mb-5">
          <div className="text-xs font-medium text-slate-300">Quick preview accounts</div>
          {SAMPLE_ACCOUNTS.map((acct) => {
            const isActive = currentUser?.id === acct.id;
            const roleLabel =
              acct.role === 'admin'
                ? 'Scout HQ Admin (simulated)'
                : acct.role === 'partner'
                ? 'Approved Partner · My Shop'
                : 'Player · Joins free';
            return (
              <button
                key={acct.id}
                type="button"
                onClick={() => onSignIn(acct)}
                className={`w-full min-h-[52px] rounded-2xl px-3.5 py-2.5 text-left flex items-center gap-3 border transition-colors ${
                  isActive
                    ? 'bg-amber-400/18 border-amber-300/60 text-white'
                    : 'bg-white/[0.04] border-sky-200/15 hover:bg-white/[0.08] text-slate-100'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-[#0c1f44] border border-sky-200/20 flex items-center justify-center text-amber-300 shrink-0">
                  {acct.role === 'admin' ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : acct.role === 'partner' ? (
                    <Store className="w-4 h-4" />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{acct.name}</div>
                  <div className="text-xs text-slate-300 truncate">{roleLabel}</div>
                </div>
                {isActive && (
                  <span className="text-xs font-medium text-amber-300 shrink-0">Active</span>
                )}
              </button>
            );
          })}
        </div>

        <form onSubmit={handlePlayerSubmit} className="pt-4 border-t border-sky-200/15 space-y-3">
          <div>
            <label htmlFor="custom-player-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Or continue with a custom preview player name
            </label>
            <input
              id="custom-player-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Jordan Lee"
              className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-300 outline-none"
            />
            {error && <p className="text-xs text-rose-300 mt-1.5">{error}</p>}
          </div>
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#08152d] font-pixel text-xs px-4 transition-colors active:scale-[0.99]"
          >
            Continue as player
          </button>
        </form>

        {currentUser && (
          <button
            type="button"
            onClick={onSignOut}
            className="mt-3 w-full min-h-[44px] rounded-xl border border-sky-200/20 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
          >
            Sign out of {currentUser.name}
          </button>
        )}
      </div>
    </div>
  );
}
