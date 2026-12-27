import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Store,
  TicketCheck,
  Trophy,
} from 'lucide-react';
import { QUEST_DEFAULTS, TREASURE_WINNER_RULE } from '../data/seedData';
import type {
  PartnerShop,
  PlayerCoupon,
  Quest,
  QuestType,
  UserAccount,
} from '../types/dropquest';
import {
  formatShortDateTime,
  formatTimeRange,
  questStatusLabel,
  questTypeLabel,
  toLocalDateTimeInputValue,
} from '../services/repository';
import { PipGuide } from './PipGuide';

interface PartnerViewProps {
  currentUser: UserAccount | null;
  shops: PartnerShop[];
  quests: Quest[];
  coupons: PlayerCoupon[];
  simulateCouponSaveFailure: boolean;
  onToggleSimulateFailure: (enabled: boolean) => void;
  onRequestSignIn: (reason: string) => void;
  onSubmitPartnerRequest: (payload: {
    businessName: string;
    neighborhood: string;
    address: string;
    ownerName: string;
    email: string;
    note: string;
  }) => Promise<void>;
  onCreateQuest: (payload: {
    title: string;
    type: QuestType;
    instructions: string;
    startsAt: string;
    endsAt: string;
    shopId: string;
    secretCode?: string;
    judgingRule?: string;
    winnerCouponTitle: string;
    winnerCouponDetails: string;
    checkInCouponTitle?: string;
    checkInCouponDetails?: string;
  }) => Promise<{ ok: boolean; message: string; pendingCouponRetry?: boolean }>;
  onRedeemCoupon: (code: string) => Promise<{ ok: boolean; message: string; coupon?: PlayerCoupon }>;
  onPickWinner: (
    questId: string,
    submissionId: string,
    reason: string
  ) => Promise<{ ok: boolean; message: string }>;
  onRetryCouponSave: (couponId: string) => void;
}

type ShopTab = 'new' | 'redeem' | 'results';

export function PartnerView({
  currentUser,
  shops,
  quests,
  coupons,
  simulateCouponSaveFailure,
  onToggleSimulateFailure,
  onRequestSignIn,
  onSubmitPartnerRequest,
  onCreateQuest,
  onRedeemCoupon,
  onPickWinner,
  onRetryCouponSave,
}: PartnerViewProps) {
  const isApprovedPartner =
    currentUser?.role === 'partner' ||
    (currentUser?.role === 'admin' && (currentUser.partnerShopIds?.length ?? 0) > 0);

  if (!isApprovedPartner) {
    return (
      <ForBusinessesForm
        currentUser={currentUser}
        onRequestSignIn={onRequestSignIn}
        onSubmitPartnerRequest={onSubmitPartnerRequest}
      />
    );
  }

  return (
    <MyShopWorkspace
      currentUser={currentUser}
      shops={shops}
      quests={quests}
      coupons={coupons}
      simulateCouponSaveFailure={simulateCouponSaveFailure}
      onToggleSimulateFailure={onToggleSimulateFailure}
      onCreateQuest={onCreateQuest}
      onRedeemCoupon={onRedeemCoupon}
      onPickWinner={onPickWinner}
      onRetryCouponSave={onRetryCouponSave}
    />
  );
}

function ForBusinessesForm({
  currentUser,
  onRequestSignIn,
  onSubmitPartnerRequest,
}: {
  currentUser: UserAccount | null;
  onRequestSignIn: (reason: string) => void;
  onSubmitPartnerRequest: PartnerViewProps['onSubmitPartnerRequest'];
}) {
  const [businessName, setBusinessName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [ownerName, setOwnerName] = useState(currentUser?.name ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !address.trim() || !ownerName.trim() || !email.trim()) {
      setError('Fill in business name, address, owner name, and email.');
      return;
    }
    setError('');
    setSubmitting(true);
    await onSubmitPartnerRequest({
      businessName: businessName.trim(),
      neighborhood: neighborhood.trim() || 'Harbor District',
      address: address.trim(),
      ownerName: ownerName.trim(),
      email: email.trim(),
      note: note.trim(),
    });
    setSubmitting(false);
    setSubmitted(true);
    setBusinessName('');
    setNeighborhood('');
    setAddress('');
    setNote('');
  };

  return (
    <section className="h-full dq-scroll px-4 pt-4 pb-24 lg:pb-8 max-w-2xl mx-auto w-full space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-pixel text-xl text-white">For businesses</h1>
          <p className="text-xs text-sky-200/80 mt-1">
            Only approved partner shops can host quests. Players always join free and earn one-time coupons.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRequestSignIn('Switch to Samira Patel to preview the approved My Shop dashboard.')}
          className="min-h-[44px] px-4 rounded-xl border border-amber-300/40 bg-amber-400/12 hover:bg-amber-400/20 text-amber-200 font-pixel text-[11px]"
        >
          Preview partner
        </button>
      </div>

      <PipGuide tip="Interested in welcoming quests to your shop? Send a preview partner request—you can approve it inside Scout HQ." />

      {submitted ? (
        <div className="dq-glass rounded-3xl p-6 space-y-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-400/15 border border-emerald-300/35 mx-auto flex items-center justify-center text-emerald-300">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="font-pixel text-base text-white">Partner request saved</h2>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            Your preview request is now listed under Scout HQ → Partner requests. No real email or backend request was sent.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-[#071126] font-pixel text-[11px]"
          >
            Submit another
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="dq-glass rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Store className="w-4 h-4 text-amber-300" />
            Request a partner account (preview)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="biz-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Business name *
              </label>
              <input
                id="biz-name"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Harbor Print Shop"
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
              />
            </div>
            <div>
              <label htmlFor="biz-hood" className="block text-xs font-medium text-slate-300 mb-1.5">
                Neighborhood
              </label>
              <input
                id="biz-hood"
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g. Fountain Square"
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="biz-addr" className="block text-xs font-medium text-slate-300 mb-1.5">
                Street address *
              </label>
              <input
                id="biz-addr"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 22 Lantern Avenue"
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
              />
            </div>
            <div>
              <label htmlFor="biz-owner" className="block text-xs font-medium text-slate-300 mb-1.5">
                Owner or manager name *
              </label>
              <input
                id="biz-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Full name"
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
              />
            </div>
            <div>
              <label htmlFor="biz-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Contact email *
              </label>
              <input
                id="biz-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@yourshop.com"
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
              />
            </div>
          </div>

          <div>
            <label htmlFor="biz-note" className="block text-xs font-medium text-slate-300 mb-1.5">
              Quest ideas or notes (optional)
            </label>
            <textarea
              id="biz-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tell us what kind of one-time coupon quests you want to run."
              className="w-full rounded-xl bg-[#07142c]/90 border border-sky-200/25 p-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
            />
          </div>

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-xs px-4 transition-colors disabled:opacity-60"
          >
            {submitting ? 'Saving request…' : 'Send partner request'}
          </button>
        </form>
      )}
    </section>
  );
}

function MyShopWorkspace({
  currentUser,
  shops,
  quests,
  coupons,
  simulateCouponSaveFailure,
  onToggleSimulateFailure,
  onCreateQuest,
  onRedeemCoupon,
  onPickWinner,
  onRetryCouponSave,
}: Omit<PartnerViewProps, 'onRequestSignIn' | 'onSubmitPartnerRequest'>) {
  const [activeTab, setActiveTab] = useState<ShopTab>('new');

  const partnerShops = shops.filter((s) =>
    currentUser?.partnerShopIds?.includes(s.id)
  );
  const ownedShops = partnerShops.length > 0 ? partnerShops : shops.slice(0, 2);
  const ownedShopIds = new Set(ownedShops.map((s) => s.id));
  const hostedQuests = quests.filter((q) => ownedShopIds.has(q.shopId));

  // New quest form state (one-screen form, NO reward type selector)
  const [title, setTitle] = useState('');
  const [type, setType] = useState<QuestType>('treasure');
  const [instructions, setInstructions] = useState('');
  const [startsAt, setStartsAt] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 30 * 60 * 1000).toISOString())
  );
  const [endsAt, setEndsAt] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString())
  );
  const [shopId, setShopId] = useState(ownedShops[0]?.id ?? '');
  const [secretCode, setSecretCode] = useState('');
  const [judgingRule, setJudgingRule] = useState('');
  const [winnerCouponTitle, setWinnerCouponTitle] = useState('');
  const [winnerCouponDetails, setWinnerCouponDetails] = useState('');
  const [checkInCouponTitle, setCheckInCouponTitle] = useState('');
  const [checkInCouponDetails, setCheckInCouponDetails] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createFeedback, setCreateFeedback] = useState<{
    kind: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);

  // Redeem tab state
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [redeemFeedback, setRedeemFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Results winner picking state
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});
  const [selectedSubs, setSelectedSubs] = useState<Record<string, string>>({});
  const [resultsNotice, setResultsNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const pendingCoupons = coupons.filter(
    (c) => ownedShopIds.has(c.shopId) && c.status === 'pending_retry'
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !instructions.trim() || !winnerCouponTitle.trim()) {
      setCreateFeedback({
        kind: 'err',
        text: 'Add a quest name, player instructions, and a required winner coupon.',
      });
      return;
    }
    if (type === 'treasure' && !secretCode.trim()) {
      setCreateFeedback({
        kind: 'err',
        text: 'Treasure quests require a secret code.',
      });
      return;
    }
    if (type !== 'treasure' && !judgingRule.trim()) {
      setCreateFeedback({
        kind: 'err',
        text: 'Photo and creative quests require a judging rule.',
      });
      return;
    }
    if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
      setCreateFeedback({
        kind: 'err',
        text: 'End time must be after start time.',
      });
      return;
    }

    setCreateLoading(true);
    setCreateFeedback(null);
    const res = await onCreateQuest({
      title: title.trim(),
      type,
      instructions: instructions.trim(),
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      shopId,
      secretCode: type === 'treasure' ? secretCode.trim().toUpperCase() : undefined,
      judgingRule: type !== 'treasure' ? judgingRule.trim() : undefined,
      winnerCouponTitle: winnerCouponTitle.trim(),
      winnerCouponDetails:
        winnerCouponDetails.trim() || 'One-time in-store coupon for the quest winner.',
      checkInCouponTitle: checkInCouponTitle.trim() || undefined,
      checkInCouponDetails: checkInCouponDetails.trim() || undefined,
    });
    setCreateLoading(false);

    if (res.ok) {
      setCreateFeedback({
        kind: res.pendingCouponRetry ? 'warn' : 'ok',
        text: res.message,
      });
      setTitle('');
      setInstructions('');
      setSecretCode('');
      setJudgingRule('');
      setWinnerCouponTitle('');
      setWinnerCouponDetails('');
      setCheckInCouponTitle('');
      setCheckInCouponDetails('');
    } else {
      setCreateFeedback({ kind: 'err', text: res.message });
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!redeemCode.trim()) {
      setRedeemFeedback({ kind: 'err', text: 'Enter a one-time coupon code.' });
      return;
    }
    setRedeemLoading(true);
    setRedeemFeedback(null);
    const res = await onRedeemCoupon(redeemCode.trim().toUpperCase());
    setRedeemLoading(false);
    setRedeemFeedback({ kind: res.ok ? 'ok' : 'err', text: res.message });
    if (res.ok) setRedeemCode('');
  };

  const handlePickWinnerSubmit = async (quest: Quest) => {
    const subId = selectedSubs[quest.id] ?? quest.submissions[0]?.id;
    const reason = (reasonDrafts[quest.id] ?? '').trim();
    if (!subId) {
      setResultsNotice({ kind: 'err', text: 'Select a submission first.' });
      return;
    }
    if (reason.length < 6) {
      setResultsNotice({ kind: 'err', text: 'Add a short winner reason (at least 6 characters).' });
      return;
    }
    const res = await onPickWinner(quest.id, subId, reason);
    setResultsNotice({ kind: res.ok ? 'ok' : 'err', text: res.message });
  };

  const samplePartnerCodes = coupons
    .filter((c) => ownedShopIds.has(c.shopId) && c.status === 'available')
    .slice(0, 3);

  return (
    <section className="h-full dq-scroll px-4 pt-4 pb-24 lg:pb-8 max-w-4xl mx-auto w-full space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-pixel text-xl text-white">My Shop</h1>
          <p className="text-xs text-sky-200/80 mt-1">
            Approved sample partner · {ownedShops.map((s) => s.name).join(' · ')}
          </p>
        </div>

        {/* Prototype save-failure toggle to clearly demo pending/retry coupon handling */}
        <label className="min-h-[44px] inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none px-3 rounded-xl bg-white/[0.04] border border-sky-200/15">
          <input
            type="checkbox"
            checked={simulateCouponSaveFailure}
            onChange={(e) => onToggleSimulateFailure(e.target.checked)}
            className="accent-amber-400 w-4 h-4"
          />
          Simulate coupon save failure
        </label>
      </div>

      {/* EXACTLY THREE TABS: New quest, Redeem, Results */}
      <div
        role="tablist"
        aria-label="My Shop sections"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#07142c]/80 border border-sky-200/18"
      >
        {(
          [
            { id: 'new', label: 'New quest' },
            { id: 'redeem', label: 'Redeem' },
            { id: 'results', label: 'Results' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] rounded-xl font-pixel text-[11px] sm:text-xs transition-colors whitespace-nowrap px-2 ${
                active
                  ? 'bg-amber-400 text-[#071126]'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'new' && (
        <form onSubmit={handleCreateSubmit} className="dq-glass rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-pixel text-sm text-white">Create a quest</h2>
            <span className="text-[11px] text-sky-200/70 tabular-nums">
              Defaults ready: {QUEST_DEFAULTS.minPlayers}–{QUEST_DEFAULTS.maxPlayers} players · Preview approval
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="q-title" className="block text-xs font-medium text-slate-300 mb-1">
                Quest name *
              </label>
              <input
                id="q-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Dusk Window Sketch"
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
              />
            </div>

            <div>
              <label htmlFor="q-type" className="block text-xs font-medium text-slate-300 mb-1">
                Quest type *
              </label>
              <select
                id="q-type"
                value={type}
                onChange={(e) => setType(e.target.value as QuestType)}
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white outline-none focus:border-amber-300"
              >
                <option value="treasure">Treasure</option>
                <option value="photo">Photo</option>
                <option value="creative">Creative</option>
              </select>
            </div>

            <div>
              <label htmlFor="q-shop" className="block text-xs font-medium text-slate-300 mb-1">
                Shop / location *
              </label>
              <select
                id="q-shop"
                value={shopId}
                onChange={(e) => setShopId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white outline-none focus:border-amber-300"
              >
                {ownedShops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.address}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="q-instructions" className="block text-xs font-medium text-slate-300 mb-1">
                Player instructions *
              </label>
              <textarea
                id="q-instructions"
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Tell players what to look for, photograph, or make when they arrive."
                className="w-full rounded-xl bg-[#07142c]/90 border border-sky-200/25 p-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
              />
            </div>

            <div>
              <label htmlFor="q-start" className="block text-xs font-medium text-slate-300 mb-1">
                Start time *
              </label>
              <input
                id="q-start"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white outline-none focus:border-amber-300 tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="q-end" className="block text-xs font-medium text-slate-300 mb-1">
                End time *
              </label>
              <input
                id="q-end"
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white outline-none focus:border-amber-300 tabular-nums"
              />
            </div>

            {type === 'treasure' ? (
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="q-secret" className="block text-xs font-medium text-slate-300">
                  Secret code *
                </label>
                <input
                  id="q-secret"
                  type="text"
                  value={secretCode}
                  onChange={(e) => setSecretCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HARBOR9"
                  className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white uppercase placeholder:text-slate-500 outline-none focus:border-amber-300"
                />
                <p className="text-xs text-sky-200/80">Winner rule: {TREASURE_WINNER_RULE}</p>
              </div>
            ) : (
              <div className="sm:col-span-2">
                <label htmlFor="q-rule" className="block text-xs font-medium text-slate-300 mb-1">
                  Judging rule *
                </label>
                <input
                  id="q-rule"
                  type="text"
                  value={judgingRule}
                  onChange={(e) => setJudgingRule(e.target.value)}
                  placeholder="e.g. Best framing of twilight lights inside the café window."
                  className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
                />
              </div>
            )}

            <div className="sm:col-span-2 pt-2 border-t border-sky-200/15 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="q-win-title" className="block text-xs font-medium text-amber-200 mb-1">
                  Winner coupon (required) *
                </label>
                <input
                  id="q-win-title"
                  type="text"
                  value={winnerCouponTitle}
                  onChange={(e) => setWinnerCouponTitle(e.target.value)}
                  placeholder="e.g. Free Pour-Over & Pastry"
                  className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-amber-300/35 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label htmlFor="q-win-details" className="block text-xs font-medium text-slate-300 mb-1">
                  Winner coupon note
                </label>
                <input
                  id="q-win-details"
                  type="text"
                  value={winnerCouponDetails}
                  onChange={(e) => setWinnerCouponDetails(e.target.value)}
                  placeholder="One-time in-store redemption details"
                  className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label htmlFor="q-ci-title" className="block text-xs font-medium text-slate-300 mb-1">
                  Check-in coupon (optional)
                </label>
                <input
                  id="q-ci-title"
                  type="text"
                  value={checkInCouponTitle}
                  onChange={(e) => setCheckInCouponTitle(e.target.value)}
                  placeholder="e.g. 15% Off Any Drink"
                  className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label htmlFor="q-ci-details" className="block text-xs font-medium text-slate-300 mb-1">
                  Check-in coupon note
                </label>
                <input
                  id="q-ci-details"
                  type="text"
                  value={checkInCouponDetails}
                  onChange={(e) => setCheckInCouponDetails(e.target.value)}
                  placeholder="Valid during quest hours"
                  className="w-full min-h-[44px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
                />
              </div>
            </div>
          </div>

          {createFeedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs border ${
                createFeedback.kind === 'ok'
                  ? 'bg-emerald-400/12 border-emerald-300/35 text-emerald-100'
                  : createFeedback.kind === 'warn'
                  ? 'bg-amber-400/14 border-amber-300/35 text-amber-100'
                  : 'bg-rose-500/12 border-rose-300/35 text-rose-100'
              }`}
            >
              {createFeedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={createLoading}
            className="w-full min-h-[48px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-xs px-4 transition-colors disabled:opacity-60"
          >
            {createLoading ? 'Saving quest…' : 'Submit quest for approval'}
          </button>
        </form>
      )}

      {activeTab === 'redeem' && (
        <div className="space-y-4">
          <form onSubmit={handleRedeem} className="dq-glass rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <TicketCheck className="w-5 h-5 text-amber-300" />
              <h2 className="font-pixel text-sm text-white">Redeem one-time coupon</h2>
            </div>
            <p className="text-xs text-slate-300">
              Enter a player’s one-time coupon code to verify and mark it redeemed locally in this preview.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="Coupon code"
                value={redeemCode}
                onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                placeholder="DQ-HR99-WINR"
                className="flex-1 min-h-[46px] rounded-xl bg-[#07142c]/90 border border-sky-200/25 px-3.5 text-sm font-mono uppercase text-white placeholder:text-slate-500 outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                disabled={redeemLoading}
                className="min-h-[46px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-xs shrink-0 disabled:opacity-60"
              >
                {redeemLoading ? 'Checking…' : 'Redeem'}
              </button>
            </div>
            {redeemFeedback && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs border ${
                  redeemFeedback.kind === 'ok'
                    ? 'bg-emerald-400/12 border-emerald-300/35 text-emerald-100'
                    : 'bg-rose-500/12 border-rose-300/35 text-rose-100'
                }`}
              >
                {redeemFeedback.text}
              </div>
            )}

            {samplePartnerCodes.length > 0 && (
              <div className="pt-3 border-t border-sky-200/15 space-y-2">
                <div className="text-[11px] text-sky-200/80">Sample redeemable codes for your shops:</div>
                <div className="flex flex-wrap gap-2">
                  {samplePartnerCodes.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setRedeemCode(c.code)}
                      className="min-h-[44px] px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-sky-200/20 text-xs font-mono text-amber-300"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>

          {pendingCoupons.length > 0 && (
            <div className="dq-glass rounded-3xl p-4 space-y-2.5">
              <h3 className="font-pixel text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Pending coupon saves
              </h3>
              {pendingCoupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-rose-500/10 border border-rose-300/30 p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{c.title}</div>
                    <div className="text-rose-100/80 font-mono">{c.code} · {c.ownerName}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRetryCouponSave(c.id)}
                    className="min-h-[44px] px-3 rounded-xl bg-rose-400 text-[#071126] font-pixel text-[11px] flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'results' && (
        <div className="space-y-4">
          {resultsNotice && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs border ${
                resultsNotice.kind === 'ok'
                  ? 'bg-emerald-400/12 border-emerald-300/35 text-emerald-100'
                  : 'bg-rose-500/12 border-rose-300/35 text-rose-100'
              }`}
            >
              {resultsNotice.text}
            </div>
          )}

          {hostedQuests.length === 0 ? (
            <div className="dq-glass rounded-3xl p-6 text-center text-sm text-slate-300">
              No hosted quests yet. Create one in the New quest tab.
            </div>
          ) : (
            hostedQuests.map((quest) => (
              <article key={quest.id} className="dq-glass rounded-3xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-sky-200/80 mb-0.5">
                      {quest.shopName} · {questTypeLabel(quest.type)} · {questStatusLabel(quest.status)}
                    </div>
                    <h2 className="font-pixel text-sm sm:text-base text-white">{quest.title}</h2>
                    <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      {formatTimeRange(quest.startsAt, quest.endsAt)} · {quest.checkedInPlayerIds.length} check-ins ·{' '}
                      {quest.submissions.length} submissions
                    </div>
                  </div>
                  <div className="text-xs text-amber-300 font-medium">
                    Winner gets: {quest.winnerCoupon.title}
                  </div>
                </div>

                {quest.winner ? (
                  <div className="rounded-2xl bg-emerald-400/10 border border-emerald-300/30 p-3 text-xs space-y-1">
                    <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <Trophy className="w-4 h-4" />
                      Winner: {quest.winner.playerName}
                    </div>
                    <p className="text-emerald-50/90">{quest.winner.reason}</p>
                    <p className="text-emerald-200/70 tabular-nums">
                      Decided {formatShortDateTime(quest.winner.decidedAt)} by {quest.winner.decidedBy}
                    </p>
                  </div>
                ) : quest.type !== 'treasure' && quest.submissions.length > 0 ? (
                  <div className="space-y-3 pt-2 border-t border-sky-200/15">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {quest.submissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-2xl overflow-hidden border border-sky-200/20 bg-[#07142c]/70 flex gap-3 p-2"
                        >
                          {sub.imageUrl && (
                            <img
                              src={sub.imageUrl}
                              alt={`Submission by ${sub.playerName}`}
                              referrerPolicy="no-referrer"
                              className="w-16 h-16 rounded-xl object-cover shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{sub.playerName}</div>
                            <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">{sub.note}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
                      <select
                        aria-label={`Select winner for ${quest.title}`}
                        value={selectedSubs[quest.id] ?? quest.submissions[0]?.id}
                        onChange={(e) =>
                          setSelectedSubs((prev) => ({ ...prev, [quest.id]: e.target.value }))
                        }
                        className="min-h-[44px] rounded-xl bg-[#07142c] border border-sky-200/25 px-3 text-sm text-white"
                      >
                        {quest.submissions.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.playerName}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={reasonDrafts[quest.id] ?? ''}
                        onChange={(e) =>
                          setReasonDrafts((prev) => ({ ...prev, [quest.id]: e.target.value }))
                        }
                        placeholder="Reason for winner"
                        className="min-h-[44px] rounded-xl bg-[#07142c] border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={() => handlePickWinnerSubmit(quest)}
                        className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071126] font-pixel text-[11px]"
                      >
                        Pick winner
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {quest.type === 'treasure'
                      ? `Waiting for first correct code (${quest.secretCode ?? 'hidden'}).`
                      : 'No submissions yet.'}
                  </p>
                )}
              </article>
            ))
          )}
        </div>
      )}
    </section>
  );
}
