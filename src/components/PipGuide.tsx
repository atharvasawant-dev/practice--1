import { useState } from 'react';
import { X } from 'lucide-react';
import { ASSETS } from '../data/seedData';

interface PipGuideProps {
  tip: string;
  compact?: boolean;
}

export function PipGuide({ tip, compact = false }: PipGuideProps) {
  const [open, setOpen] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open tip from Pip"
        className="dq-glass-strong flex items-center gap-2 rounded-2xl p-1.5 pr-3 min-h-[44px] text-left transition-transform active:scale-95 hover:border-amber-400/40"
      >
        <div className="w-8 h-8 rounded-xl overflow-hidden bg-[#0c1933] border border-amber-400/35 shrink-0 flex items-center justify-center">
          {!imgFailed ? (
            <img
              src={ASSETS.pipFox}
              alt="Pip the fox guide"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover pixel-art"
            />
          ) : (
            <span className="font-pixel text-[11px] text-amber-300">P</span>
          )}
        </div>
        <span className="font-pixel text-[11px] text-amber-300 whitespace-nowrap">Pip</span>
      </button>
    );
  }

  return (
    <div
      className={`dq-glass dq-animate-in rounded-2xl flex items-start gap-2.5 ${
        compact ? 'p-2.5 max-w-[300px]' : 'p-3 w-full'
      }`}
      role="note"
      aria-label="Pip tip"
    >
      <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#0c1933] border border-amber-400/40 shrink-0 flex items-center justify-center shadow-inner">
        {!imgFailed ? (
          <img
            src={ASSETS.pipFox}
            alt="Pip the fox guide"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover pixel-art"
          />
        ) : (
          <span className="font-pixel text-xs text-amber-300">PIP</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-pixel text-[10px] text-amber-300 leading-none mb-1">Pip says</div>
        <p className="text-xs leading-snug text-slate-200">{tip}</p>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Hide Pip tip"
        className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center text-slate-400 hover:text-white transition-colors shrink-0 rounded-xl"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
