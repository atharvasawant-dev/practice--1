import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Info,
  Map as MapIcon,
  MapPin,
  Search,
  ShieldAlert,
  Store,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { PLACE_LANDMARKS, QUEST_DEFAULTS } from './data/seedData';
import type {
  AppState,
  PlayerCoupon,
  Quest,
  QuestReport,
  QuestType,
  UserAccount,
} from './types/dropquest';
import {
  dropQuestRepository,
  generateCouponCode,
  questStatusLabel,
  questTypeLabel,
} from './services/repository';
import { RetroMap } from './components/RetroMap';
import { PipGuide } from './components/PipGuide';
import { QuestSheet } from './components/QuestSheet';
import { AuthModal } from './components/AuthModal';
import { CouponsView } from './components/CouponsView';
import { PartnerView } from './components/PartnerView';
import { AdminView } from './components/AdminView';
import { RunInfoModal } from './components/RunInfoModal';

type AppView = 'map' | 'coupons' | 'partner' | 'admin';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function App() {
  const [state, setState] = useState<AppState>(() => dropQuestRepository.load());
  const [view, setView] = useState<AppView>('map');
  const [selectedQuestId, setSelectedQuestId] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<{ x: number; y: number; key: number } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const [locating, setLocating] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [infoOpen, setInfoOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    dropQuestRepository.save(state);
  }, [state]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const selectedQuest = useMemo(
    () => state.quests.find((q) => q.id === selectedQuestId) ?? null,
    [state.quests, selectedQuestId]
  );

  const isApprovedPartner =
    state.currentUser?.role === 'partner' ||
    (state.currentUser?.role === 'admin' && (state.currentUser.partnerShopIds?.length ?? 0) > 0);

  const partnerTabLabel = isApprovedPartner ? 'My Shop' : 'For businesses';

  // Place & quest search suggestions (no filter tabs, no radius menu)
  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const visibleQuests = state.quests.filter((item) => item.status !== 'pending_approval');

    const questMatches = visibleQuests
      .filter(
        (item) =>
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.shopName.toLowerCase().includes(q) ||
          item.neighborhood.toLowerCase().includes(q) ||
          item.landmark.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .map((item) => ({
        kind: 'quest' as const,
        id: item.id,
        title: item.title,
        subtitle: `${item.shopName} · ${questTypeLabel(item.type)} · ${questStatusLabel(item.status)}`,
        x: item.mapX,
        y: item.mapY,
        quest: item,
      }));

    const placeMatches = PLACE_LANDMARKS.filter(
      (lm) =>
        q &&
        (lm.name.toLowerCase().includes(q) || lm.neighborhood.toLowerCase().includes(q))
    )
      .slice(0, 3)
      .map((lm) => ({
        kind: 'place' as const,
        id: lm.id,
        title: lm.name,
        subtitle: `${lm.neighborhood} · Preview map landmark`,
        x: lm.x,
        y: lm.y,
      }));

    return [...questMatches, ...placeMatches];
  }, [searchQuery, state.quests]);

  const pipTip = useMemo(() => {
    if (selectedQuest) {
      if (selectedQuest.winner) return 'This quest has a winner! Tap another pin to explore free quests.';
      if (selectedQuest.status === 'live' && selectedQuest.type === 'treasure') {
        return 'Check in with "I’m here" (preview), then enter the secret code to claim the winner coupon.';
      }
      if (selectedQuest.status === 'live') {
        return 'Check in first, then pick a local photo to submit for preview judging.';
      }
      return 'Tap Play free to join early—checking in opens once the quest goes live.';
    }
    return 'Tap any lantern pin on the harbor map to view a free quest and its one-time partner coupon.';
  }, [selectedQuest]);

  const openSignIn = (reason?: string) => {
    setAuthReason(reason);
    setAuthOpen(true);
  };

  const handleSignIn = (user: UserAccount) => {
    setState((prev) => ({ ...prev, currentUser: user }));
    setAuthOpen(false);
    setAuthReason(undefined);
    showToast(`Signed in as ${user.name} (simulated preview account).`);
  };

  const handleSignOut = () => {
    setState((prev) => ({ ...prev, currentUser: null }));
    setAuthOpen(false);
    showToast('Signed out of preview account.');
  };

  const handleLocate = async () => {
    setLocating(true);
    await wait(380);
    const previewPos = { x: 42, y: 45, label: 'Harbor Avenue (preview)' };
    setState((prev) => ({ ...prev, playerLocation: previewPos }));
    setFocusTarget({ x: previewPos.x, y: previewPos.y, key: Date.now() });
    setLocating(false);
    showToast('Centered on simulated preview location on Harbor Avenue.');
  };

  const handleSelectQuest = (quest: Quest) => {
    setSelectedQuestId(quest.id);
    setFocusTarget({ x: quest.mapX, y: quest.mapY, key: Date.now() });
    setSearchOpen(false);
  };

  const handleJoinQuest = (questId: string): { alreadyJoined: boolean } => {
    const user = state.currentUser;
    if (!user) return { alreadyJoined: false };
    const quest = state.quests.find((q) => q.id === questId);
    if (!quest) return { alreadyJoined: false };

    if (quest.joinedPlayerIds.includes(user.id)) {
      // Idempotent join: treat already joined as success
      return { alreadyJoined: true };
    }

    setState((prev) => ({
      ...prev,
      quests: prev.quests.map((q) =>
        q.id === questId ? { ...q, joinedPlayerIds: [...q.joinedPlayerIds, user.id] } : q
      ),
    }));
    showToast(`Joined "${quest.title}" free!`);
    return { alreadyJoined: false };
  };

  const handleCheckIn = async (
    questId: string
  ): Promise<{ ok: boolean; coupon?: PlayerCoupon; error?: string }> => {
    const user = state.currentUser;
    if (!user) return { ok: false, error: 'Sign in first.' };
    await wait(450);

    const quest = state.quests.find((q) => q.id === questId);
    if (!quest) return { ok: false, error: 'Quest not found.' };

    let issuedCoupon: PlayerCoupon | undefined;
    const alreadyHasCheckInCoupon = state.coupons.some(
      (c) => c.questId === quest.id && c.ownerId === user.id && c.kind === 'checkin'
    );

    if (quest.checkInCoupon && !alreadyHasCheckInCoupon) {
      const saveFailed = state.simulateCouponSaveFailure;
      issuedCoupon = {
        id: `cpn-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        code: generateCouponCode(quest.shopName),
        ownerId: user.id,
        ownerName: user.name,
        questId: quest.id,
        questTitle: quest.title,
        shopId: quest.shopId,
        shopName: quest.shopName,
        kind: 'checkin',
        title: quest.checkInCoupon.title,
        details: quest.checkInCoupon.details,
        status: saveFailed ? 'pending_retry' : 'available',
        issuedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        lastError: saveFailed
          ? 'Simulated coupon save failure. Turn off simulation or tap Retry to save locally.'
          : undefined,
        isPreviewSample: true,
      };
    }

    setState((prev) => ({
      ...prev,
      quests: prev.quests.map((q) =>
        q.id === questId && !q.checkedInPlayerIds.includes(user.id)
          ? { ...q, checkedInPlayerIds: [...q.checkedInPlayerIds, user.id] }
          : q
      ),
      coupons: issuedCoupon ? [issuedCoupon, ...prev.coupons] : prev.coupons,
    }));

    return { ok: true, coupon: issuedCoupon };
  };

  const handleSubmitTreasureCode = async (
    questId: string,
    rawCode: string
  ): Promise<{ ok: boolean; won: boolean; message: string; coupon?: PlayerCoupon }> => {
    const user = state.currentUser;
    if (!user) return { ok: false, won: false, message: 'Sign in first.' };
    await wait(420);

    const quest = state.quests.find((q) => q.id === questId);
    if (!quest) return { ok: false, won: false, message: 'Quest not found.' };
    if (quest.winner) {
      return { ok: false, won: false, message: `Already won by ${quest.winner.playerName}.` };
    }

    const expected = (quest.secretCode ?? '').trim().toUpperCase();
    const attempt = rawCode.trim().toUpperCase();

    if (attempt !== expected) {
      return {
        ok: true,
        won: false,
        message: 'Not the right code yet. Double-check the clue and try again.',
      };
    }

    const saveFailed = state.simulateCouponSaveFailure;
    const winCoupon: PlayerCoupon = {
      id: `cpn-win-${Date.now()}`,
      code: generateCouponCode(quest.shopName),
      ownerId: user.id,
      ownerName: user.name,
      questId: quest.id,
      questTitle: quest.title,
      shopId: quest.shopId,
      shopName: quest.shopName,
      kind: 'winner',
      title: quest.winnerCoupon.title,
      details: quest.winnerCoupon.details,
      status: saveFailed ? 'pending_retry' : 'available',
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      lastError: saveFailed
        ? 'Simulated save error while issuing winner coupon. Tap Retry to complete.'
        : undefined,
      isPreviewSample: true,
    };

    const subId = `sub-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      quests: prev.quests.map((q) =>
        q.id === questId
          ? {
              ...q,
              status: 'ended',
              submissions: [
                ...q.submissions,
                {
                  id: subId,
                  questId: q.id,
                  playerId: user.id,
                  playerName: user.name,
                  type: 'treasure',
                  submittedAt: new Date().toISOString(),
                  codeAttempt: attempt,
                  isWinner: true,
                  isPreviewSample: true,
                },
              ],
              winner: {
                playerId: user.id,
                playerName: user.name,
                submissionId: subId,
                reason: quest.treasureWinnerRule,
                decidedAt: new Date().toISOString(),
                decidedBy: 'Automatic (preview)',
              },
            }
          : q
      ),
      coupons: [winCoupon, ...prev.coupons],
    }));

    return {
      ok: true,
      won: true,
      coupon: winCoupon,
      message: saveFailed
        ? `Correct code! You won, but coupon ${winCoupon.code} needs Retry to finish saving.`
        : `Correct code! You won "${quest.winnerCoupon.title}". Coupon ${winCoupon.code} is saved in My Coupons.`,
    };
  };

  const handleSubmitMediaEntry = async (
    questId: string,
    payload: { note: string; imageUrl: string }
  ): Promise<{ ok: boolean; message: string }> => {
    const user = state.currentUser;
    if (!user) return { ok: false, message: 'Sign in first.' };
    await wait(420);

    const newSub = {
      id: `sub-${Date.now()}`,
      questId,
      playerId: user.id,
      playerName: user.name,
      type: (state.quests.find((q) => q.id === questId)?.type ?? 'photo') as QuestType,
      submittedAt: new Date().toISOString(),
      note: payload.note,
      imageUrl: payload.imageUrl,
      isPreviewSample: true,
    };

    setState((prev) => ({
      ...prev,
      quests: prev.quests.map((q) =>
        q.id === questId ? { ...q, submissions: [newSub, ...q.submissions] } : q
      ),
    }));
    showToast('Entry submitted locally for preview judging.');
    return { ok: true, message: 'Entry uploaded locally! Try "Preview host judging" below to pick a winner.' };
  };

  const handlePickWinner = async (
    questId: string,
    submissionId: string,
    reason: string
  ): Promise<{ ok: boolean; message: string; coupon?: PlayerCoupon }> => {
    await wait(350);
    const quest = state.quests.find((q) => q.id === questId);
    const sub = quest?.submissions.find((s) => s.id === submissionId);
    if (!quest || !sub) return { ok: false, message: 'Submission not found.' };

    const saveFailed = state.simulateCouponSaveFailure;
    const winCoupon: PlayerCoupon = {
      id: `cpn-win-${Date.now()}`,
      code: generateCouponCode(quest.shopName),
      ownerId: sub.playerId,
      ownerName: sub.playerName,
      questId: quest.id,
      questTitle: quest.title,
      shopId: quest.shopId,
      shopName: quest.shopName,
      kind: 'winner',
      title: quest.winnerCoupon.title,
      details: quest.winnerCoupon.details,
      status: saveFailed ? 'pending_retry' : 'available',
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      lastError: saveFailed
        ? 'Simulated save interruption issuing the winner coupon. Tap Retry.'
        : undefined,
      isPreviewSample: true,
    };

    const judgeName = state.currentUser?.name ?? `${quest.shopName} Host (preview)`;

    setState((prev) => ({
      ...prev,
      quests: prev.quests.map((q) =>
        q.id === questId
          ? {
              ...q,
              status: 'ended',
              submissions: q.submissions.map((s) => ({
                ...s,
                isWinner: s.id === submissionId,
              })),
              winner: {
                playerId: sub.playerId,
                playerName: sub.playerName,
                submissionId: sub.id,
                reason,
                decidedAt: new Date().toISOString(),
                decidedBy: judgeName,
              },
            }
          : q
      ),
      coupons: [winCoupon, ...prev.coupons],
    }));

    return {
      ok: true,
      coupon: winCoupon,
      message: saveFailed
        ? `Winner saved (${sub.playerName}), but winner coupon is pending retry.`
        : `Winner confirmed: ${sub.playerName}. Issued ${winCoupon.code}.`,
    };
  };

  const handleRetryCouponSave = (couponId: string) => {
    setState((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) =>
        c.id === couponId ? { ...c, status: 'available', lastError: undefined } : c
      ),
    }));
    showToast('Coupon save retried and confirmed locally!');
  };

  const handleReportQuest = (questId: string, reason: string, details: string) => {
    const quest = state.quests.find((q) => q.id === questId);
    if (!quest) return;
    const report: QuestReport = {
      id: `rep-${Date.now()}`,
      questId: quest.id,
      questTitle: quest.title,
      shopName: quest.shopName,
      reporterName: state.currentUser?.name ?? 'Guest player',
      reason,
      details,
      createdAt: new Date().toISOString(),
      status: 'open',
      isPreviewSample: true,
    };
    setState((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
    showToast('Report confirmed locally and added to Scout HQ.');
  };

  const handleSubmitPartnerRequest = async (payload: {
    businessName: string;
    neighborhood: string;
    address: string;
    ownerName: string;
    email: string;
    note: string;
  }) => {
    await wait(380);
    setState((prev) => ({
      ...prev,
      partnerRequests: [
        {
          id: `req-${Date.now()}`,
          ...payload,
          submittedAt: new Date().toISOString(),
          status: 'pending',
          isPreviewSample: true,
        },
        ...prev.partnerRequests,
      ],
    }));
    showToast(`Saved partner request for ${payload.businessName}.`);
  };

  const handleCreateQuest = async (payload: {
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
  }) => {
    await wait(420);
    const shop = state.shops.find((s) => s.id === payload.shopId);
    if (!shop) return { ok: false, message: 'Selected shop not found.' };

    const newQuest: Quest = {
      id: `quest-${Date.now()}`,
      title: payload.title,
      shopId: shop.id,
      shopName: shop.name,
      neighborhood: shop.neighborhood,
      landmark: shop.address,
      mapX: Math.max(15, Math.min(85, shop.mapX + (Math.random() * 6 - 3))),
      mapY: Math.max(15, Math.min(72, shop.mapY + (Math.random() * 6 - 3))),
      type: payload.type,
      status: 'pending_approval',
      instructions: payload.instructions,
      startsAt: payload.startsAt,
      endsAt: payload.endsAt,
      secretCode: payload.secretCode,
      judgingRule: payload.judgingRule,
      winnerCoupon: {
        title: payload.winnerCouponTitle,
        details: payload.winnerCouponDetails,
      },
      checkInCoupon: payload.checkInCouponTitle
        ? {
            title: payload.checkInCouponTitle,
            details: payload.checkInCouponDetails || 'One-time check-in coupon.',
          }
        : undefined,
      ...QUEST_DEFAULTS,
      joinedPlayerIds: [],
      checkedInPlayerIds: [],
      submissions: [],
      isPreviewSample: true,
    };

    const simulatedFail = state.simulateCouponSaveFailure;
    let draftCoupon: PlayerCoupon | undefined;
    if (simulatedFail) {
      draftCoupon = {
        id: `cpn-pending-${Date.now()}`,
        code: generateCouponCode(shop.name),
        ownerId: state.currentUser?.id ?? 'user-player-maya',
        ownerName: state.currentUser?.name ?? 'Pending Winner Slot',
        questId: newQuest.id,
        questTitle: newQuest.title,
        shopId: shop.id,
        shopName: shop.name,
        kind: 'winner',
        title: newQuest.winnerCoupon.title,
        details: 'Simulated coupon template save retry record.',
        status: 'pending_retry',
        issuedAt: new Date().toISOString(),
        expiresAt: newQuest.endsAt,
        lastError: 'Simulated coupon save failure during quest creation. Retry from Redeem tab or My Coupons.',
        isPreviewSample: true,
      };
    }

    setState((prev) => ({
      ...prev,
      quests: [newQuest, ...prev.quests],
      coupons: draftCoupon ? [draftCoupon, ...prev.coupons] : prev.coupons,
    }));

    return {
      ok: true,
      pendingCouponRetry: simulatedFail,
      message: simulatedFail
        ? `"${newQuest.title}" saved as pending approval, with a pending coupon retry queued in Redeem.`
        : `"${newQuest.title}" submitted to Scout HQ → Quest approvals. Approve it there to show on the map.`,
    };
  };

  const handleRedeemCoupon = async (
    rawCode: string
  ): Promise<{ ok: boolean; message: string; coupon?: PlayerCoupon }> => {
    await wait(340);
    const code = rawCode.trim().toUpperCase();
    const coupon = state.coupons.find((c) => c.code.toUpperCase() === code);
    if (!coupon) {
      return { ok: false, message: `Code "${code}" was not found in preview coupons.` };
    }
    if (coupon.status === 'redeemed') {
      return { ok: false, message: `Code "${code}" was already redeemed.` };
    }
    if (coupon.status === 'expired') {
      return { ok: false, message: `Code "${code}" has expired.` };
    }
    if (coupon.status === 'pending_retry') {
      return {
        ok: false,
        message: `Code "${code}" is still pending save. Tap Retry below before redeeming.`,
      };
    }

    setState((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) =>
        c.id === coupon.id
          ? { ...c, status: 'redeemed', redeemedAt: new Date().toISOString() }
          : c
      ),
    }));
    return {
      ok: true,
      coupon,
      message: `Redeemed "${coupon.title}" (${coupon.code}) for ${coupon.ownerName}.`,
    };
  };

  const handleApprovePartnerRequest = (requestId: string) => {
    setState((prev) => {
      const req = prev.partnerRequests.find((r) => r.id === requestId);
      if (!req) return prev;
      const newShopId = `shop-${Date.now()}`;
      return {
        ...prev,
        partnerRequests: prev.partnerRequests.map((r) =>
          r.id === requestId ? { ...r, status: 'approved' } : r
        ),
        shops: [
          ...prev.shops,
          {
            id: newShopId,
            name: req.businessName,
            neighborhood: req.neighborhood,
            address: req.address,
            category: 'Partner Shop',
            mapX: 50,
            mapY: 42,
            planName: 'Starter Partner',
            staff: [
              {
                id: `staff-${Date.now()}`,
                name: req.ownerName,
                role: 'Owner',
                email: req.email,
                active: true,
              },
            ],
          },
        ],
      };
    });
  };

  const handleDeclinePartnerRequest = (requestId: string) => {
    setState((prev) => ({
      ...prev,
      partnerRequests: prev.partnerRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'declined' } : r
      ),
    }));
  };

  const handleApproveQuest = (questId: string) => {
    setState((prev) => ({
      ...prev,
      quests: prev.quests.map((q) => (q.id === questId ? { ...q, status: 'live' } : q)),
    }));
  };

  const handleToggleStaffActive = (shopId: string, staffId: string) => {
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) =>
        s.id === shopId
          ? {
              ...s,
              staff: s.staff.map((m) =>
                m.id === staffId ? { ...m, active: !m.active } : m
              ),
            }
          : s
      ),
    }));
  };

  const handleUpdateReportStatus = (reportId: string, status: QuestReport['status']) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
    }));
  };

  const handleResetData = () => {
    const fresh = dropQuestRepository.reset();
    setState(fresh);
    setSelectedQuestId(null);
    setView('map');
    showToast('Preview data reset to initial sample state.');
  };

  return (
    <div className="h-dvh w-full overflow-hidden flex flex-col bg-[#071126] relative">
      {/* Compact Top Bar — single row, safe-area aware */}
      <header className="shrink-0 z-40 h-[52px] sm:h-[58px] pt-safe px-3 sm:px-5 dq-glass-strong border-x-0 border-t-0 flex items-center justify-between gap-3">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => setView('map')}
          className="font-pixel text-sm sm:text-base text-amber-300 whitespace-nowrap shrink-0 min-h-[44px] flex items-center gap-2 focus-visible:rounded-lg"
        >
          DropQuest
        </button>

        {/* Zone 2: Desktop Single-line Nav Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          {(
            [
              { id: 'map', label: 'Map' },
              { id: 'coupons', label: 'My Coupons' },
              { id: 'partner', label: partnerTabLabel },
              { id: 'admin', label: 'Scout HQ' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`min-h-[44px] px-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                view === item.id
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Info + Sign-in / Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            aria-label="Preview notes and run instructions"
            title="Preview notes & run instructions"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-sky-200/85 hover:text-white hover:bg-white/[0.06]"
          >
            <Info className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openSignIn()}
            className="min-h-[44px] px-3 sm:px-4 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 text-amber-200 font-pixel text-[11px] whitespace-nowrap shrink-0 flex items-center gap-1.5 max-w-[148px]"
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{state.currentUser ? state.currentUser.name.split(' ')[0] : 'Sign in'}</span>
          </button>
        </div>
      </header>

      {/* Main Content Stage — fills remaining height with ZERO page scroll */}
      <main className="flex-1 min-h-0 relative overflow-hidden">
        {view === 'map' && (
          <div className="relative w-full h-full">
            <RetroMap
              quests={state.quests}
              selectedQuestId={selectedQuestId}
              focusTarget={focusTarget}
              playerLocation={state.playerLocation}
              onSelectQuest={handleSelectQuest}
              onLocate={handleLocate}
              locating={locating}
            />

            {/* Floating Place Search Bar + Suggestions Dropdown */}
            <div
              ref={searchBoxRef}
              className="absolute top-3 left-3 right-3 sm:right-auto sm:w-[360px] lg:left-4 lg:top-4 z-20 space-y-1.5"
            >
              <div className="dq-glass-strong rounded-2xl flex items-center px-3 gap-2 min-h-[46px]">
                <Search className="w-4 h-4 text-amber-300 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search quests, shops, or places…"
                  aria-label="Search preview quests and places"
                  className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-slate-400 outline-none py-2"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    aria-label="Clear search"
                    className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Preview data label */}
              <div className="px-1.5 flex items-center justify-between text-[11px] text-sky-100/80 drop-shadow">
                <span>Preview data · Sample harbor town</span>
              </div>

              {searchOpen && (
                <div className="dq-glass-strong rounded-2xl overflow-hidden divide-y divide-sky-200/12 max-h-[280px] dq-scroll">
                  {searchSuggestions.length === 0 ? (
                    <div className="p-3.5 text-xs text-slate-300">
                      No matching preview quests or places found.
                    </div>
                  ) : (
                    searchSuggestions.map((item) => (
                      <button
                        key={`${item.kind}-${item.id}`}
                        type="button"
                        onClick={() => {
                          setSearchQuery(item.title);
                          setSearchOpen(false);
                          if (item.kind === 'quest') {
                            handleSelectQuest(item.quest);
                          } else {
                            setSelectedQuestId(null);
                            setFocusTarget({ x: item.x, y: item.y, key: Date.now() });
                          }
                        }}
                        className="w-full min-h-[48px] px-3.5 py-2.5 text-left hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors"
                      >
                        <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">{item.title}</div>
                          <div className="text-[11px] text-slate-300 truncate">{item.subtitle}</div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Pip Fox Guide (stays out of the way when sheet opens on mobile) */}
            <div
              className={`absolute left-3 bottom-3 lg:left-auto lg:right-16 lg:bottom-6 z-20 ${
                selectedQuest ? 'hidden lg:block' : 'block'
              }`}
            >
              <PipGuide tip={pipTip} compact />
            </div>

            {/* Quest Details Card / Sheet */}
            {selectedQuest && (
              <QuestSheet
                quest={selectedQuest}
                currentUser={state.currentUser}
                playerCoupons={state.coupons.filter(
                  (c) => !state.currentUser || c.ownerId === state.currentUser.id
                )}
                simulateCouponSaveFailure={state.simulateCouponSaveFailure}
                onClose={() => setSelectedQuestId(null)}
                onRequestSignIn={openSignIn}
                onJoinQuest={handleJoinQuest}
                onCheckIn={handleCheckIn}
                onSubmitTreasureCode={handleSubmitTreasureCode}
                onSubmitMediaEntry={handleSubmitMediaEntry}
                onPickWinner={handlePickWinner}
                onRetryCouponSave={handleRetryCouponSave}
                onReportQuest={handleReportQuest}
                onOpenCoupons={() => {
                  setSelectedQuestId(null);
                  setView('coupons');
                }}
              />
            )}
          </div>
        )}

        {view === 'coupons' && (
          <CouponsView
            coupons={state.coupons}
            currentUser={state.currentUser}
            onRetrySave={handleRetryCouponSave}
            onRequestSignIn={() => openSignIn('Sign in to view or earn coupons in your preview session.')}
            onBackToMap={() => setView('map')}
          />
        )}

        {view === 'partner' && (
          <PartnerView
            currentUser={state.currentUser}
            shops={state.shops}
            quests={state.quests}
            coupons={state.coupons}
            simulateCouponSaveFailure={state.simulateCouponSaveFailure}
            onToggleSimulateFailure={(enabled) =>
              setState((prev) => ({ ...prev, simulateCouponSaveFailure: enabled }))
            }
            onRequestSignIn={openSignIn}
            onSubmitPartnerRequest={handleSubmitPartnerRequest}
            onCreateQuest={handleCreateQuest}
            onRedeemCoupon={handleRedeemCoupon}
            onPickWinner={handlePickWinner}
            onRetryCouponSave={handleRetryCouponSave}
          />
        )}

        {view === 'admin' && (
          <AdminView
            partnerRequests={state.partnerRequests}
            shops={state.shops}
            quests={state.quests}
            reports={state.reports}
            billingRecords={state.billingRecords}
            onApprovePartnerRequest={handleApprovePartnerRequest}
            onDeclinePartnerRequest={handleDeclinePartnerRequest}
            onApproveQuest={handleApproveQuest}
            onToggleStaffActive={handleToggleStaffActive}
            onUpdateReportStatus={handleUpdateReportStatus}
            onPickWinner={handlePickWinner}
          />
        )}

        {/* Quiet Transient Action Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="dq-glass-strong dq-animate-in fixed top-[64px] left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl text-xs font-medium text-amber-100 border-amber-300/35 max-w-[92vw] text-center"
          >
            {toast}
          </div>
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation (4 crisp tabs, 60px tall + safe area) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden shrink-0 z-40 h-[60px] pb-safe dq-glass-strong border-x-0 border-b-0 grid grid-cols-4 items-center"
      >
        {(
          [
            { id: 'map', label: 'Map', icon: MapIcon },
            { id: 'coupons', label: 'Coupons', icon: Ticket },
            { id: 'partner', label: isApprovedPartner ? 'My Shop' : 'Business', icon: Store },
            { id: 'admin', label: 'Scout HQ', icon: ShieldAlert },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-amber-300' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-pixel text-[9px] leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {authOpen && (
        <AuthModal
          currentUser={state.currentUser}
          reason={authReason}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onClose={() => setAuthOpen(false)}
        />
      )}

      {infoOpen && (
        <RunInfoModal
          onClose={() => setInfoOpen(false)}
          onResetData={handleResetData}
        />
      )}
    </div>
  );
}
