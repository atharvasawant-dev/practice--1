import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flag,
  ImagePlus,
  KeyRound,
  MapPin,
  RefreshCw,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import type { PlayerCoupon, Quest, UserAccount } from '../types/dropquest';
import { formatTimeRange, questStatusLabel, questTypeLabel } from '../services/repository';

interface QuestSheetProps {
  quest: Quest;
  currentUser: UserAccount | null;
  playerCoupons: PlayerCoupon[];
  simulateCouponSaveFailure: boolean;
  onClose: () => void;
  onRequestSignIn: (reason: string) => void;
  onJoinQuest: (questId: string) => { alreadyJoined: boolean };
  onCheckIn: (questId: string) => Promise<{ ok: boolean; coupon?: PlayerCoupon; error?: string }>;
  onSubmitTreasureCode: (
    questId: string,
    code: string
  ) => Promise<{ ok: boolean; won: boolean; message: string; coupon?: PlayerCoupon }>;
  onSubmitMediaEntry: (
    questId: string,
    payload: { note: string; imageUrl: string }
  ) => Promise<{ ok: boolean; message: string }>;
  onPickWinner: (
    questId: string,
    submissionId: string,
    reason: string
  ) => Promise<{ ok: boolean; message: string; coupon?: PlayerCoupon }>;
  onRetryCouponSave: (couponId: string) => void;
  onReportQuest: (questId: string, reason: string, details: string) => void;
  onOpenCoupons: () => void;
}

export function QuestSheet({
  quest,
  currentUser,
  playerCoupons,
  simulateCouponSaveFailure,
  onClose,
  onRequestSignIn,
  onJoinQuest,
  onCheckIn,
  onSubmitTreasureCode,
  onSubmitMediaEntry,
  onPickWinner,
  onRetryCouponSave,
  onReportQuest,
  onOpenCoupons,
}: QuestSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [joinNotice, setJoinNotice] = useState<string | null>(null);
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [checkInNotice, setCheckInNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const [codeInput, setCodeInput] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeFeedback, setCodeFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [mediaNote, setMediaNote] = useState('');
  const [mediaPreview, setMediaPreview] = useState<string>('');
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaFeedback, setMediaFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [showJudging, setShowJudging] = useState(false);
  const [selectedSubId, setSelectedSubId] = useState<string>(quest.submissions[0]?.id ?? '');
  const [winnerReason, setWinnerReason] = useState('');
  const [judgeLoading, setJudgeLoading] = useState(false);
  const [judgeFeedback, setJudgeFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('Wrong location or hours');
  const [reportDetails, setReportDetails] = useState('');
  const [reportConfirmed, setReportConfirmed] = useState(false);

  const isJoined = currentUser ? quest.joinedPlayerIds.includes(currentUser.id) : false;
  const isCheckedIn = currentUser ? quest.checkedInPlayerIds.includes(currentUser.id) : false;
  const pendingQuestCoupon = playerCoupons.find(
    (c) => c.questId === quest.id && c.status === 'pending_retry'
  );
  const canJudgePreview =
    quest.type !== 'treasure' &&
    (currentUser?.role === 'partner' || currentUser?.role === 'admin' || true);

  const handlePlay = () => {
    if (!currentUser) {
      onRequestSignIn('Sign in with a simulated preview account to join this quest free.');
      return;
    }
    const result = onJoinQuest(quest.id);
    if (result.alreadyJoined) {
      setJoinNotice("You're already in this quest — treated as success! Ready to play.");
    } else {
      setJoinNotice("You're in! Free to play—check in when the quest is live.");
    }
  };

  const handleCheckIn = async () => {
    if (!currentUser) {
      onRequestSignIn('Sign in first to simulate your location check-in.');
      return;
    }
    setCheckInLoading(true);
    setCheckInNotice(null);
    const res = await onCheckIn(quest.id);
    setCheckInLoading(false);
    if (res.ok && res.coupon?.status === 'pending_retry') {
      setCheckInNotice({
        kind: 'warn',
        text: 'Checked in (preview). Check-in coupon save is pending—tap Retry below.',
      });
    } else if (res.ok && res.coupon) {
      setCheckInNotice({
        kind: 'ok',
        text: `Checked in (preview location). Saved coupon ${res.coupon.code} to My Coupons.`,
      });
    } else if (res.ok) {
      setCheckInNotice({
        kind: 'ok',
        text: 'Checked in (preview location). This quest offers a winner coupon only.',
      });
    } else {
      setCheckInNotice({ kind: 'warn', text: res.error ?? 'Check-in failed. Please retry.' });
    }
  };

  const handleTreasureSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequestSignIn('Sign in first to submit a secret code.');
      return;
    }
    if (!codeInput.trim()) {
      setCodeFeedback({ kind: 'err', text: 'Enter the secret code to check it.' });
      return;
    }
    setCodeLoading(true);
    setCodeFeedback(null);
    const res = await onSubmitTreasureCode(quest.id, codeInput.trim());
    setCodeLoading(false);
    setCodeFeedback({ kind: res.won ? 'ok' : 'err', text: res.message });
    if (res.won) setCodeInput('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMediaFeedback({ kind: 'err', text: 'Please select an image file (JPG, PNG, or WebP).' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaPreview(reader.result);
        setMediaFeedback(null);
      }
    };
    reader.onerror = () => {
      setMediaFeedback({ kind: 'err', text: 'Could not read that local image file.' });
    };
    reader.readAsDataURL(file);
  };

  const handleMediaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequestSignIn('Sign in first to upload a preview entry.');
      return;
    }
    if (!mediaPreview) {
      setMediaFeedback({ kind: 'err', text: 'Choose a local photo first (or use a sample preview image).' });
      return;
    }
    setMediaLoading(true);
    setMediaFeedback(null);
    const res = await onSubmitMediaEntry(quest.id, {
      note: mediaNote.trim() || 'Submitted locally for preview judging.',
      imageUrl: mediaPreview,
    });
    setMediaLoading(false);
    if (res.ok) {
      setMediaFeedback({ kind: 'ok', text: res.message });
      setMediaNote('');
      setMediaPreview('');
    } else {
      setMediaFeedback({ kind: 'err', text: res.message });
    }
  };

  const handleConfirmWinner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubId) {
      setJudgeFeedback({ kind: 'err', text: 'Select a submission to pick as winner.' });
      return;
    }
    if (winnerReason.trim().length < 6) {
      setJudgeFeedback({ kind: 'err', text: 'Add a short reason (at least 6 characters).' });
      return;
    }
    setJudgeLoading(true);
    setJudgeFeedback(null);
    const res = await onPickWinner(quest.id, selectedSubId, winnerReason.trim());
    setJudgeLoading(false);
    setJudgeFeedback({ kind: res.ok ? 'ok' : 'err', text: res.message });
    if (res.ok) {
      setShowJudging(false);
      setWinnerReason('');
    }
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onReportQuest(quest.id, reportReason, reportDetails.trim());
    setReportConfirmed(true);
    setShowReportForm(false);
    setReportDetails('');
  };

  const samplePreviewImage = quest.type === 'creative' ? ASSETS.sampleSketch : ASSETS.sampleLatte;

  return (
    <aside
      aria-label={`Quest details for ${quest.title}`}
      className="dq-glass-strong dq-animate-in fixed inset-x-0 bottom-[60px] lg:inset-x-auto lg:left-4 lg:top-[72px] lg:bottom-4 lg:w-[410px] z-30 rounded-t-3xl lg:rounded-3xl max-h-[68dvh] lg:max-h-none flex flex-col overflow-hidden"
    >
      {/* Mobile drag affordance bar */}
      <div className="lg:hidden pt-2.5 flex justify-center shrink-0">
        <div className="w-10 h-1 rounded-full bg-sky-200/30" />
      </div>

      {/* Header */}
      <div className="px-4 pt-3 lg:pt-4 pb-3 border-b border-sky-200/15 flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-sky-200/85 mb-1">
            <span>{questTypeLabel(quest.type)}</span>
            <span aria-hidden="true">·</span>
            <span>{questStatusLabel(quest.status)}</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300/90">Preview data</span>
          </div>
          <h2 className="font-pixel text-base sm:text-[17px] text-white leading-snug text-balance">
            {quest.title}
          </h2>
          <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">
              {quest.shopName} · {quest.neighborhood}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quest card"
          className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/5 shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 dq-scroll px-4 py-4 space-y-4">
        {/* Coupon Banner */}
        <div className="rounded-2xl bg-amber-400/12 border border-amber-300/30 p-3.5 space-y-1.5">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
            <Ticket className="w-4 h-4 shrink-0" />
            <span>Winner gets: {quest.winnerCoupon.title}</span>
          </div>
          <p className="text-xs text-amber-100/80 leading-relaxed">{quest.winnerCoupon.details}</p>
          {quest.checkInCoupon && (
            <p className="text-xs text-sky-100/85 pt-1.5 border-t border-amber-300/18">
              Check-in coupon: <strong className="font-medium text-white">{quest.checkInCoupon.title}</strong>
            </p>
          )}
        </div>

        {/* Task & Schedule */}
        <div className="space-y-2">
          <p className="text-sm text-slate-100 leading-relaxed">{quest.instructions}</p>
          <div className="flex items-start gap-2 text-xs text-slate-300 pt-1">
            <Clock className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
            <div className="tabular-nums">{formatTimeRange(quest.startsAt, quest.endsAt)}</div>
          </div>
          <p className="text-xs text-sky-200/75">
            {quest.type === 'treasure'
              ? quest.treasureWinnerRule
              : `Judging rule: ${quest.judgingRule ?? 'Host picks the best entry.'}`}
          </p>
        </div>

        {/* Decided Winner Callout */}
        {quest.winner && (
          <div className="rounded-2xl bg-emerald-400/10 border border-emerald-300/30 p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
              <Trophy className="w-4 h-4 shrink-0" />
              <span>Winner: {quest.winner.playerName}</span>
            </div>
            <p className="text-xs text-emerald-50/90 leading-relaxed">{quest.winner.reason}</p>
            <div className="text-[11px] text-emerald-200/70">
              Chosen by {quest.winner.decidedBy} · Preview result
            </div>
          </div>
        )}

        {/* Pending coupon save retry prompt */}
        {pendingQuestCoupon && (
          <div className="rounded-2xl bg-rose-500/12 border border-rose-300/35 p-3.5 flex items-start justify-between gap-3">
            <div className="text-xs text-rose-100 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
                Coupon save pending
              </div>
              <p className="text-rose-100/80">{pendingQuestCoupon.lastError ?? 'Could not save coupon locally.'}</p>
            </div>
            <button
              type="button"
              onClick={() => onRetryCouponSave(pendingQuestCoupon.id)}
              className="min-h-[44px] px-3 rounded-xl bg-rose-400 text-[#071126] font-pixel text-[11px] shrink-0 flex items-center gap-1.5 hover:bg-rose-300"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Join notice */}
        {joinNotice && (
          <div className="rounded-xl bg-sky-400/12 border border-sky-300/30 px-3 py-2.5 text-xs text-sky-100 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
            <span>{joinNotice}</span>
          </div>
        )}

        {/* Primary Play CTA */}
        <div className="flex flex-col gap-2.5">
          {quest.status !== 'ended' && (
            <button
              type="button"
              onClick={handlePlay}
              className="w-full min-h-[48px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-xs px-4 transition-colors active:scale-[0.99] dq-amber-glow"
            >
              {isJoined ? 'Joined · Play quest' : 'Play free'}
            </button>
          )}

          {/* Live Check-in Button */}
          {quest.status === 'live' && isJoined && (
            <div className="rounded-2xl bg-white/[0.04] border border-sky-200/15 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">
                  {isCheckedIn ? 'Checked in (preview)' : 'At the location?'}
                </span>
                <span className="text-[11px] text-sky-200/70">Simulated check-in</span>
              </div>
              {!isCheckedIn ? (
                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={checkInLoading}
                  className="w-full min-h-[44px] rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-300/40 text-sky-100 font-pixel text-[11px] px-4 transition-colors disabled:opacity-60"
                >
                  {checkInLoading ? 'Simulating check-in…' : "I'm here"}
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 text-xs text-emerald-300">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Preview check-in recorded
                  </span>
                  <button
                    type="button"
                    onClick={onOpenCoupons}
                    className="min-h-[44px] px-2 text-amber-300 hover:underline font-medium"
                  >
                    My Coupons
                  </button>
                </div>
              )}
              <p className="text-[11px] text-slate-400 leading-snug">
                Location check-in is simulated in this preview prototype; no real GPS data leaves your device.
                {simulateCouponSaveFailure ? ' Coupon save failure test is currently on.' : ''}
              </p>
              {checkInNotice && (
                <p
                  className={`text-xs leading-snug ${
                    checkInNotice.kind === 'ok' ? 'text-emerald-200' : 'text-amber-200'
                  }`}
                >
                  {checkInNotice.text}
                </p>
              )}
            </div>
          )}

          {quest.status === 'upcoming' && (
            <div className="text-xs text-sky-200/80 text-center py-1">
              Check-in opens when this quest goes live.
            </div>
          )}
        </div>

        {/* Treasure Secret Code Form */}
        {quest.type === 'treasure' && quest.status === 'live' && isJoined && !quest.winner && (
          <form onSubmit={handleTreasureSubmit} className="pt-3 border-t border-sky-200/15 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="treasure-code-input" className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-amber-300" />
                Enter secret code
              </label>
              {quest.secretCode && (
                <span className="text-[11px] text-amber-200/80">
                  Preview code: <strong className="font-semibold">{quest.secretCode}</strong>
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                id="treasure-code-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Type secret code"
                className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 uppercase focus:border-amber-300 outline-none"
              />
              <button
                type="submit"
                disabled={codeLoading}
                className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-[11px] shrink-0 disabled:opacity-60"
              >
                {codeLoading ? 'Checking…' : 'Submit'}
              </button>
            </div>
            {codeFeedback && (
              <p className={`text-xs ${codeFeedback.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>
                {codeFeedback.text}
              </p>
            )}
          </form>
        )}

        {/* Photo / Creative Local Upload Form */}
        {quest.type !== 'treasure' && quest.status === 'live' && isJoined && (
          <form onSubmit={handleMediaSubmit} className="pt-3 border-t border-sky-200/15 space-y-3">
            <div className="text-xs font-medium text-slate-200">
              Submit {quest.type === 'photo' ? 'photo' : 'creative entry'} for preview judging
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            {mediaPreview ? (
              <div className="relative rounded-2xl overflow-hidden border border-sky-200/25 bg-[#07142c]">
                <img
                  src={mediaPreview}
                  alt="Selected preview entry"
                  className="w-full h-40 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setMediaPreview('')}
                  aria-label="Remove selected image"
                  className="absolute top-2 right-2 min-w-[44px] min-h-[44px] rounded-xl bg-[#071126]/85 text-white flex items-center justify-center border border-white/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[46px] rounded-xl border border-dashed border-sky-300/40 bg-sky-500/10 hover:bg-sky-500/18 text-xs font-medium text-sky-100 flex items-center justify-center gap-2 px-3"
                >
                  <ImagePlus className="w-4 h-4 text-sky-300" />
                  Choose local image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMediaPreview(samplePreviewImage);
                    setMediaFeedback(null);
                  }}
                  className="min-h-[46px] rounded-xl border border-sky-200/20 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 px-3"
                >
                  Use sample photo
                </button>
              </div>
            )}
            <input
              type="text"
              value={mediaNote}
              onChange={(e) => setMediaNote(e.target.value)}
              placeholder="Short caption (optional)"
              className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-300 outline-none"
            />
            <button
              type="submit"
              disabled={mediaLoading}
              className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-[11px] px-4 disabled:opacity-60"
            >
              {mediaLoading ? 'Submitting…' : 'Submit preview entry'}
            </button>
            {mediaFeedback && (
              <p className={`text-xs ${mediaFeedback.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>
                {mediaFeedback.text}
              </p>
            )}
          </form>
        )}

        {/* Submissions & Host Winner Selection Preview for Photo/Creative */}
        {quest.type !== 'treasure' && quest.submissions.length > 0 && (
          <div className="pt-3 border-t border-sky-200/15 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-200">
                Preview entries ({quest.submissions.length})
              </div>
              {!quest.winner && canJudgePreview && (
                <button
                  type="button"
                  onClick={() => {
                    setShowJudging((prev) => !prev);
                    setSelectedSubId(quest.submissions[0]?.id ?? '');
                  }}
                  className="min-h-[44px] px-2 text-xs font-medium text-amber-300 hover:underline"
                >
                  {showJudging ? 'Cancel judging' : 'Preview host judging'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {quest.submissions.map((sub) => (
                <div
                  key={sub.id}
                  className={`rounded-2xl overflow-hidden border ${
                    sub.isWinner ? 'border-emerald-300/70' : 'border-sky-200/15'
                  } bg-[#07142c]/80`}
                >
                  {sub.imageUrl && (
                    <img
                      src={sub.imageUrl}
                      alt={`Entry by ${sub.playerName}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-24 object-cover"
                    />
                  )}
                  <div className="p-2">
                    <div className="text-xs font-medium text-white truncate">
                      {sub.playerName}
                      {sub.isWinner ? ' · Winner' : ''}
                    </div>
                    {sub.note && <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">{sub.note}</p>}
                  </div>
                </div>
              ))}
            </div>

            {showJudging && !quest.winner && (
              <form
                onSubmit={handleConfirmWinner}
                className="rounded-2xl bg-amber-400/10 border border-amber-300/30 p-3 space-y-2.5"
              >
                <div className="text-xs font-semibold text-amber-200">
                  Host winner selection (preview)
                </div>
                <select
                  aria-label="Choose winning submission"
                  value={selectedSubId}
                  onChange={(e) => setSelectedSubId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[#07142c] border border-sky-200/25 px-3 text-sm text-white outline-none focus:border-amber-300"
                >
                  {quest.submissions.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.playerName}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  value={winnerReason}
                  onChange={(e) => setWinnerReason(e.target.value)}
                  placeholder="Why did this entry win?"
                  className="w-full rounded-xl bg-[#07142c] border border-sky-200/25 p-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
                />
                <button
                  type="submit"
                  disabled={judgeLoading}
                  className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-[11px] disabled:opacity-60"
                >
                  {judgeLoading ? 'Saving winner…' : 'Confirm winner'}
                </button>
                {judgeFeedback && (
                  <p className={`text-xs ${judgeFeedback.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {judgeFeedback.text}
                  </p>
                )}
              </form>
            )}
          </div>
        )}

        {/* Report Quest Link */}
        <div className="pt-2 border-t border-sky-200/12">
          {reportConfirmed ? (
            <div className="text-xs text-emerald-300 flex items-center gap-1.5 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Report saved locally for Scout HQ preview review.
            </div>
          ) : !showReportForm ? (
            <button
              type="button"
              onClick={() => setShowReportForm(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-amber-300 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              Report quest
            </button>
          ) : (
            <form onSubmit={handleReportSubmit} className="space-y-2.5 py-1">
              <div className="text-xs font-medium text-slate-200">Report this quest (local preview)</div>
              <select
                aria-label="Report reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#07142c] border border-sky-200/25 px-3 text-sm text-white"
              >
                <option>Wrong location or hours</option>
                <option>Secret code missing or unreadable</option>
                <option>Coupon unavailable at shop</option>
                <option>Ended quest still waiting on winner</option>
              </select>
              <input
                type="text"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Optional details"
                className="w-full min-h-[44px] rounded-xl bg-[#07142c] border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-[#071126] font-pixel text-[11px]"
                >
                  Send report
                </button>
                <button
                  type="button"
                  onClick={() => setShowReportForm(false)}
                  className="min-h-[44px] px-3 rounded-xl border border-sky-200/20 text-xs text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </aside>
  );
}
