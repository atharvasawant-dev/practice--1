import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Flag,
  ShieldAlert,
  Store,
  Trophy,
  UserPlus,
} from 'lucide-react';
import type {
  BillingActivityRecord,
  PartnerRequest,
  PartnerShop,
  Quest,
  QuestReport,
} from '../types/dropquest';
import {
  formatShortDateTime,
  isQuestOverdueForDecision,
  questStatusLabel,
  questTypeLabel,
} from '../services/repository';

type AdminSection = 'requests' | 'shops' | 'approvals' | 'reports' | 'billing' | 'overdue';

interface AdminViewProps {
  partnerRequests: PartnerRequest[];
  shops: PartnerShop[];
  quests: Quest[];
  reports: QuestReport[];
  billingRecords: BillingActivityRecord[];
  onApprovePartnerRequest: (requestId: string) => void;
  onDeclinePartnerRequest: (requestId: string) => void;
  onApproveQuest: (questId: string) => void;
  onToggleStaffActive: (shopId: string, staffId: string) => void;
  onUpdateReportStatus: (reportId: string, status: QuestReport['status']) => void;
  onPickWinner: (
    questId: string,
    submissionId: string,
    reason: string
  ) => Promise<{ ok: boolean; message: string }>;
}

export function AdminView({
  partnerRequests,
  shops,
  quests,
  reports,
  billingRecords,
  onApprovePartnerRequest,
  onDeclinePartnerRequest,
  onApproveQuest,
  onToggleStaffActive,
  onUpdateReportStatus,
  onPickWinner,
}: AdminViewProps) {
  const [section, setSection] = useState<AdminSection>('requests');
  const [winnerReasonMap, setWinnerReasonMap] = useState<Record<string, string>>({});
  const [winnerSubMap, setWinnerSubMap] = useState<Record<string, string>>({});
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const pendingQuests = quests.filter((q) => q.status === 'pending_approval');
  const overdueQuests = quests.filter(isQuestOverdueForDecision);

  const tabs: { id: AdminSection; label: string; count?: number }[] = [
    { id: 'requests', label: 'Partner requests', count: partnerRequests.filter((r) => r.status === 'pending').length },
    { id: 'shops', label: 'Shops & staff', count: shops.length },
    { id: 'approvals', label: 'Quest approvals', count: pendingQuests.length },
    { id: 'reports', label: 'Reports', count: reports.filter((r) => r.status === 'open').length },
    { id: 'billing', label: 'Billing activity' },
    { id: 'overdue', label: 'Overdue decisions', count: overdueQuests.length },
  ];

  const handleOverdueDecision = async (quest: Quest) => {
    const subId = winnerSubMap[quest.id] ?? quest.submissions[0]?.id;
    const reason = (winnerReasonMap[quest.id] ?? '').trim();
    if (!subId || reason.length < 6) {
      setActionNotice('Choose a submission and add a short winner reason (6+ chars).');
      return;
    }
    const res = await onPickWinner(quest.id, subId, reason);
    setActionNotice(res.message);
  };

  return (
    <section className="h-full dq-scroll px-4 pt-4 pb-24 lg:pb-8 max-w-5xl mx-auto w-full space-y-4">
      <div className="space-y-2">
        <h1 className="font-pixel text-xl text-white">Scout HQ</h1>
        <div className="rounded-2xl bg-amber-400/12 border border-amber-300/35 px-3.5 py-2.5 text-xs text-amber-100 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            <strong className="font-semibold text-white">Prototype-only admin screen.</strong>{' '}
            Permissions are simulated locally for preview review—no real authentication, billing charge, or server action occurs here.
          </span>
        </div>
      </div>

      {/* Scrollable clean segmented section switcher */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {tabs.map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id);
                setActionNotice(null);
              }}
              className={`min-h-[44px] px-3.5 rounded-xl font-pixel text-[11px] whitespace-nowrap shrink-0 transition-colors border ${
                active
                  ? 'bg-amber-400 text-[#071126] border-amber-200'
                  : 'bg-[#0b1d3f]/75 text-slate-300 border-sky-200/15 hover:text-white'
              }`}
            >
              {tab.label}
              {typeof tab.count === 'number' && tab.count > 0 ? ` (${tab.count})` : ''}
            </button>
          );
        })}
      </div>

      {actionNotice && (
        <div className="rounded-xl bg-sky-400/12 border border-sky-300/30 px-3.5 py-2.5 text-xs text-sky-100">
          {actionNotice}
        </div>
      )}

      {section === 'requests' && (
        <div className="space-y-3">
          {partnerRequests.length === 0 ? (
            <div className="dq-glass rounded-3xl p-6 text-center text-sm text-slate-300">
              No partner requests yet.
            </div>
          ) : (
            partnerRequests.map((req) => (
              <article key={req.id} className="dq-glass rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-sky-200/80 flex items-center gap-2">
                    <UserPlus className="w-3.5 h-3.5 text-amber-300" />
                    <span>{req.status === 'pending' ? 'Pending review' : req.status === 'approved' ? 'Approved' : 'Declined'}</span>
                    <span aria-hidden="true">·</span>
                    <span>Preview request</span>
                  </div>
                  <h2 className="text-base font-semibold text-white">{req.businessName}</h2>
                  <p className="text-xs text-slate-300">
                    {req.ownerName} · {req.email} · {req.address} ({req.neighborhood})
                  </p>
                  {req.note && <p className="text-xs text-slate-400">{req.note}</p>}
                </div>
                {req.status === 'pending' && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onApprovePartnerRequest(req.id);
                        setActionNotice(`Approved ${req.businessName} locally and added to Shops & staff.`);
                      }}
                      className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-[#071126] font-pixel text-[11px]"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeclinePartnerRequest(req.id);
                        setActionNotice(`Declined ${req.businessName} locally.`);
                      }}
                      className="min-h-[44px] px-3 rounded-xl border border-sky-200/20 text-xs text-slate-300 hover:text-white"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {section === 'shops' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {shops.map((shop) => (
            <article key={shop.id} className="dq-glass rounded-3xl p-4 space-y-3">
              <div>
                <div className="text-xs text-sky-200/80 flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-amber-300" />
                  {shop.neighborhood} · {shop.planName}
                </div>
                <h2 className="text-base font-semibold text-white mt-0.5">{shop.name}</h2>
                <p className="text-xs text-slate-400">{shop.address}</p>
              </div>
              <div className="space-y-2 pt-2 border-t border-sky-200/12">
                <div className="text-[11px] text-slate-300 font-medium">Staff (preview)</div>
                {shop.staff.map((member) => (
                  <div key={member.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="text-slate-100 truncate">
                        {member.name} · <span className="text-slate-400">{member.role}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{member.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleStaffActive(shop.id, member.id)}
                      className={`min-h-[44px] px-3 rounded-xl border text-[11px] shrink-0 ${
                        member.active
                          ? 'border-emerald-300/35 text-emerald-200 bg-emerald-400/10'
                          : 'border-slate-500/40 text-slate-400 bg-white/[0.03]'
                      }`}
                    >
                      {member.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {section === 'approvals' && (
        <div className="space-y-3">
          {pendingQuests.length === 0 ? (
            <div className="dq-glass rounded-3xl p-6 text-center text-sm text-slate-300 space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-300 mx-auto mb-1" />
              All submitted quests are approved. Create a new quest in My Shop to test approval again.
            </div>
          ) : (
            pendingQuests.map((quest) => (
              <article key={quest.id} className="dq-glass rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-sky-200/80">
                    {quest.shopName} · {questTypeLabel(quest.type)} · {questStatusLabel(quest.status)}
                  </div>
                  <h2 className="text-base font-semibold text-white">{quest.title}</h2>
                  <p className="text-xs text-slate-300">{quest.instructions}</p>
                  <p className="text-xs text-amber-300">Winner gets: {quest.winnerCoupon.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApproveQuest(quest.id);
                    setActionNotice(`Approved "${quest.title}" — it is now live on the retro map!`);
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-[#071126] font-pixel text-[11px] shrink-0"
                >
                  Approve quest
                </button>
              </article>
            ))
          )}
        </div>
      )}

      {section === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="dq-glass rounded-3xl p-6 text-center text-sm text-slate-300">
              No quest reports recorded.
            </div>
          ) : (
            reports.map((rep) => (
              <article key={rep.id} className="dq-glass rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-sky-200/80 flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5 text-amber-300" />
                    <span>{rep.status === 'open' ? 'Open' : rep.status === 'reviewed' ? 'Reviewed' : 'Dismissed'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatShortDateTime(rep.createdAt)}</span>
                  </div>
                  <h2 className="text-base font-semibold text-white">
                    {rep.questTitle} <span className="text-xs font-normal text-slate-400">({rep.shopName})</span>
                  </h2>
                  <p className="text-xs text-slate-200">{rep.reason}</p>
                  {rep.details && <p className="text-xs text-slate-400">{rep.details}</p>}
                  <p className="text-[11px] text-slate-500">Reported by {rep.reporterName} (preview)</p>
                </div>
                {rep.status === 'open' && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateReportStatus(rep.id, 'reviewed')}
                      className="min-h-[44px] px-3.5 rounded-xl bg-amber-400 text-[#071126] font-pixel text-[11px]"
                    >
                      Mark reviewed
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateReportStatus(rep.id, 'dismissed')}
                      className="min-h-[44px] px-3 rounded-xl border border-sky-200/20 text-xs text-slate-300"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {section === 'billing' && (
        <div className="dq-glass rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-pixel text-sm text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-amber-300" />
              Partner plan billing (sample)
            </h2>
            <span className="text-[11px] text-slate-400">Read-only preview · No player funds</span>
          </div>
          <div className="divide-y divide-sky-200/12">
            {billingRecords.map((rec) => (
              <div key={rec.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold text-white">
                    {rec.shopName} · <span className="font-normal text-slate-300">{rec.planName}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {rec.periodLabel} · {rec.referenceCode} · {formatShortDateTime(rec.invoiceDate)}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="font-medium text-slate-100">{rec.amountLabel}</div>
                  <div
                    className={`text-[11px] ${
                      rec.status === 'paid'
                        ? 'text-emerald-300'
                        : rec.status === 'pending'
                        ? 'text-amber-300'
                        : 'text-sky-200'
                    }`}
                  >
                    {rec.status === 'paid' ? 'Paid' : rec.status === 'pending' ? 'Pending' : 'Upcoming'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'overdue' && (
        <div className="space-y-3">
          {overdueQuests.length === 0 ? (
            <div className="dq-glass rounded-3xl p-6 text-center text-sm text-slate-300">
              <Trophy className="w-6 h-6 text-emerald-300 mx-auto mb-1" />
              No overdue photo or creative winner decisions.
            </div>
          ) : (
            overdueQuests.map((quest) => (
              <article key={quest.id} className="dq-glass rounded-3xl p-4 space-y-3 border-amber-300/35">
                <div className="space-y-0.5">
                  <div className="text-xs text-amber-300 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Ended · Winner needed · {questTypeLabel(quest.type)}
                  </div>
                  <h2 className="font-pixel text-sm text-white">{quest.title}</h2>
                  <p className="text-xs text-slate-300">
                    {quest.shopName} · Ended {formatShortDateTime(quest.endsAt)} · {quest.submissions.length} submissions
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {quest.submissions.map((sub) => (
                    <div key={sub.id} className="flex items-center gap-2.5 rounded-xl bg-[#07142c]/70 border border-sky-200/15 p-2">
                      {sub.imageUrl && (
                        <img
                          src={sub.imageUrl}
                          alt={sub.playerName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 text-xs">
                        <div className="font-medium text-white truncate">{sub.playerName}</div>
                        <div className="text-[11px] text-slate-400 truncate">{sub.note}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
                  <select
                    aria-label={`Select overdue winner for ${quest.title}`}
                    value={winnerSubMap[quest.id] ?? quest.submissions[0]?.id}
                    onChange={(e) =>
                      setWinnerSubMap((prev) => ({ ...prev, [quest.id]: e.target.value }))
                    }
                    className="min-h-[44px] rounded-xl bg-[#07142c] border border-sky-200/25 px-3 text-sm text-white"
                  >
                    {quest.submissions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.playerName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={winnerReasonMap[quest.id] ?? ''}
                    onChange={(e) =>
                      setWinnerReasonMap((prev) => ({ ...prev, [quest.id]: e.target.value }))
                    }
                    placeholder="Reason for winner decision"
                    className="min-h-[44px] rounded-xl bg-[#07142c] border border-sky-200/25 px-3 text-sm text-white placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleOverdueDecision(quest)}
                    className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-[#071126] font-pixel text-[11px]"
                  >
                    Decide winner
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </section>
  );
}
