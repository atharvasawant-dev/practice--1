import { RotateCcw, X } from 'lucide-react';

interface RunInfoModalProps {
  onClose: () => void;
  onResetData: () => void;
}

export function RunInfoModal({ onClose, onResetData }: RunInfoModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030916]/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="run-info-title"
    >
      <div className="dq-glass-strong dq-animate-in w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] max-h-[88dvh] dq-scroll space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="run-info-title" className="font-pixel text-base text-white">
              Preview notes & setup
            </h2>
            <p className="text-xs text-sky-200/80 mt-1">
              Standalone DropQuest prototype using local browser state.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview notes"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-slate-200 leading-relaxed">
          <div className="rounded-2xl bg-white/[0.04] border border-sky-200/15 p-3.5 space-y-1.5">
            <div className="font-semibold text-white">Works locally right now</div>
            <p className="text-slate-300">
              Retro map panning/zooming, place search suggestions, simulated locate & check-in, prototype sign-in, idempotent Play/join, treasure secret code winning, local photo/creative entry previews, host winner selection with reason, My Coupons statuses & pending-save retry, quest reporting, For businesses requests, My Shop (New quest, Redeem, Results), and Scout HQ moderation views.
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.04] border border-sky-200/15 p-3.5 space-y-1.5">
            <div className="font-semibold text-white">Needs a real backend later</div>
            <p className="text-slate-300">
              Real user authentication, server-side role/permission enforcement, GPS geofence verification, encrypted secret codes, atomic first-correct-code winner locking, image upload storage, transactional one-time coupon issuance & redemption, partner billing webhooks, and abuse/report notifications.
            </p>
          </div>

          <div className="rounded-2xl bg-[#07142c]/90 border border-sky-200/15 p-3.5 space-y-1.5">
            <div className="font-semibold text-amber-300">Run locally (no credentials needed)</div>
            <pre className="text-[11px] font-mono text-sky-100 whitespace-pre-wrap">
              npm install{'\n'}npm run dev{'\n'}npm run build
            </pre>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-200/15">
          <button
            type="button"
            onClick={() => {
              onResetData();
              onClose();
            }}
            className="min-h-[44px] px-4 rounded-xl border border-rose-300/35 text-rose-200 hover:bg-rose-500/12 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset preview data
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-amber-400 text-[#071126] font-pixel text-[11px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
