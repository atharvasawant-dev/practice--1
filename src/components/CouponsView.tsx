import { useState } from 'react';
import { AlertTriangle, Check, Copy, RefreshCw, Ticket } from 'lucide-react';
import type { PlayerCoupon, UserAccount } from '../types/dropquest';
import { formatShortDateTime } from '../services/repository';
import { PipGuide } from './PipGuide';

interface CouponsViewProps {
  coupons: PlayerCoupon[];
  currentUser: UserAccount | null;
  onRetrySave: (couponId: string) => void;
  onRequestSignIn: () => void;
  onBackToMap: () => void;
}

export function CouponsView({
  coupons,
  currentUser,
  onRetrySave,
  onRequestSignIn,
  onBackToMap,
}: CouponsViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (coupon: PlayerCoupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
    } catch {
      // Clipboard may be blocked in restricted frames
    }
    setCopiedId(coupon.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === coupon.id ? null : prev)), 1800);
  };

  // Show user's coupons, or sample Maya preview coupons clearly labeled when browsing signed-out
  const scopedCoupons = currentUser
    ? coupons.filter((c) => c.ownerId === currentUser.id)
    : coupons.filter((c) => c.ownerId === 'user-player-maya');

  const statusText = (status: PlayerCoupon['status']) => {
    if (status === 'available') return 'Available';
    if (status === 'redeemed') return 'Redeemed';
    if (status === 'expired') return 'Expired';
    return 'Pending save';
  };

  const statusColor = (status: PlayerCoupon['status']) => {
    if (status === 'available') return 'text-emerald-300';
    if (status === 'redeemed') return 'text-sky-200/80';
    if (status === 'expired') return 'text-slate-400';
    return 'text-rose-300';
  };

  return (
    <section className="h-full dq-scroll px-4 pt-4 pb-24 lg:pb-8 max-w-4xl mx-auto w-full space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-pixel text-xl text-white">My Coupons</h1>
          <p className="text-xs text-sky-200/80 mt-1">
            {currentUser
              ? `Preview one-time coupons for ${currentUser.name}. No cash value or wallets.`
              : 'Showing sample preview coupons for Maya Chen. Sign in to view your own session.'}
          </p>
        </div>
        {!currentUser && (
          <button
            type="button"
            onClick={onRequestSignIn}
            className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-[11px]"
          >
            Sign in
          </button>
        )}
      </div>

      <PipGuide tip="Show your one-time code at the shop counter. Partners mark it redeemed in My Shop." />

      {scopedCoupons.length === 0 ? (
        <div className="dq-glass rounded-3xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-400/12 border border-amber-300/25 mx-auto flex items-center justify-center text-amber-300">
            <Ticket className="w-6 h-6" />
          </div>
          <h2 className="font-pixel text-sm text-white">No coupons yet</h2>
          <p className="text-sm text-slate-300 max-w-sm mx-auto">
            Join a free quest on the map, simulate a check-in, or win a quest to collect one-time partner coupons.
          </p>
          <button
            type="button"
            onClick={onBackToMap}
            className="min-h-[44px] px-5 rounded-xl bg-amber-400 text-[#071126] font-pixel text-[11px]"
          >
            Open map
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {scopedCoupons.map((coupon) => (
            <article
              key={coupon.id}
              className={`dq-glass rounded-3xl p-4 flex flex-col justify-between gap-3 ${
                coupon.status === 'pending_retry' ? 'border-rose-300/40' : ''
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-sky-200/80 truncate">
                    {coupon.shopName} · {coupon.kind === 'winner' ? 'Winner coupon' : 'Check-in coupon'}
                  </span>
                  <span className={`font-semibold shrink-0 ${statusColor(coupon.status)}`}>
                    {statusText(coupon.status)}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-white">{coupon.title}</h2>
                <p className="text-xs text-slate-300 leading-relaxed">{coupon.details}</p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  From: {coupon.questTitle} · Expires {formatShortDateTime(coupon.expiresAt)}
                </p>
              </div>

              {coupon.status === 'pending_retry' && (
                <div className="rounded-xl bg-rose-500/12 border border-rose-300/30 p-2.5 text-xs text-rose-100 flex items-center justify-between gap-2">
                  <span className="flex items-start gap-1.5 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                    <span className="leading-snug">{coupon.lastError ?? 'Save failed in preview.'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onRetrySave(coupon.id)}
                    className="min-h-[44px] px-3 rounded-xl bg-rose-400 text-[#071126] font-pixel text-[11px] shrink-0 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-sky-200/12">
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400">One-time preview code</div>
                  <div className="font-mono text-sm font-semibold tracking-wider text-amber-300 tabular-nums">
                    {coupon.code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(coupon)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-sky-200/20 text-xs font-medium text-white flex items-center gap-1.5 shrink-0"
                >
                  {copiedId === coupon.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
