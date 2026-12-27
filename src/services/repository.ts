import { createInitialState } from '../data/seedData';
import type { AppState, Quest } from '../types/dropquest';

const STORAGE_KEY = 'dropquest_prototype_state_v1';

/**
 * Storage repository adapter.
 * Keep all persistence behind this small interface so a real REST/GraphQL/database
 * backend can be swapped in later without rewriting UI components.
 */
export const dropQuestRepository = {
  load(): AppState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const fallback = createInitialState();
      return {
        ...fallback,
        ...parsed,
        shops: Array.isArray(parsed.shops) ? parsed.shops : fallback.shops,
        quests: Array.isArray(parsed.quests) ? parsed.quests : fallback.quests,
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : fallback.coupons,
        reports: Array.isArray(parsed.reports) ? parsed.reports : fallback.reports,
        partnerRequests: Array.isArray(parsed.partnerRequests)
          ? parsed.partnerRequests
          : fallback.partnerRequests,
        billingRecords: Array.isArray(parsed.billingRecords)
          ? parsed.billingRecords
          : fallback.billingRecords,
      };
    } catch {
      return createInitialState();
    }
  },

  save(state: AppState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors (e.g., very large uploaded preview image) gracefully
    }
  },

  reset(): AppState {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // noop
    }
    return createInitialState();
  },
};

export function generateCouponCode(shopName: string): string {
  const prefix = shopName
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase()
    .slice(0, 2)
    .padEnd(2, 'Q');
  const digits = Math.floor(10 + Math.random() * 89);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tail = '';
  for (let i = 0; i < 4; i++) {
    tail += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DQ-${prefix}${digits}-${tail}`;
}

export function formatShortDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTimeRange(startsAt: string, endsAt: string): string {
  return `${formatShortDateTime(startsAt)} – ${formatShortDateTime(endsAt)}`;
}

export function isQuestOverdueForDecision(quest: Quest): boolean {
  if (quest.type === 'treasure') return false;
  if (quest.winner) return false;
  if (quest.status === 'pending_approval') return false;
  const ended = new Date(quest.endsAt).getTime() < Date.now() || quest.status === 'ended';
  return ended && quest.submissions.length > 0;
}

export function questTypeLabel(type: Quest['type']): string {
  if (type === 'treasure') return 'Treasure';
  if (type === 'photo') return 'Photo';
  return 'Creative';
}

export function questStatusLabel(status: Quest['status']): string {
  if (status === 'live') return 'Live';
  if (status === 'upcoming') return 'Upcoming';
  if (status === 'ended') return 'Ended';
  return 'Pending approval';
}

export function toLocalDateTimeInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
