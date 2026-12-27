export type UserRole = 'guest' | 'player' | 'partner' | 'admin';

export type QuestType = 'treasure' | 'photo' | 'creative';

export type QuestStatus = 'pending_approval' | 'upcoming' | 'live' | 'ended';

export type CouponStatus = 'available' | 'redeemed' | 'expired' | 'pending_retry';

export type ReportStatus = 'open' | 'reviewed' | 'dismissed';

export type PartnerRequestStatus = 'pending' | 'approved' | 'declined';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: Exclude<UserRole, 'guest'>;
  partnerShopIds?: string[];
}

export interface ShopStaffMember {
  id: string;
  name: string;
  role: string;
  email: string;
  active: boolean;
}

export interface PartnerShop {
  id: string;
  name: string;
  neighborhood: string;
  address: string;
  category: string;
  mapX: number; // Percentage 0..100 on retro map
  mapY: number; // Percentage 0..100 on retro map
  planName: string;
  staff: ShopStaffMember[];
}

export interface CouponOffer {
  title: string;
  details: string;
}

export interface QuestSubmission {
  id: string;
  questId: string;
  playerId: string;
  playerName: string;
  type: QuestType;
  submittedAt: string;
  note?: string;
  imageUrl?: string;
  isWinner?: boolean;
  codeAttempt?: string;
  isPreviewSample?: boolean;
}

export interface QuestWinner {
  playerId: string;
  playerName: string;
  submissionId?: string;
  reason: string;
  decidedAt: string;
  decidedBy: string;
}

export interface Quest {
  id: string;
  title: string;
  shopId: string;
  shopName: string;
  neighborhood: string;
  landmark: string;
  mapX: number;
  mapY: number;
  type: QuestType;
  status: QuestStatus;
  instructions: string;
  startsAt: string; // ISO string
  endsAt: string; // ISO string
  secretCode?: string; // Treasure quests only
  judgingRule?: string; // Photo & Creative quests only
  winnerCoupon: CouponOffer;
  checkInCoupon?: CouponOffer;
  // Backend-ready quest configuration invariants
  minPlayers: 2;
  maxPlayers: 500;
  rewardKind: 'none';
  treasureWinnerRule: 'First player with the correct code wins.';
  joinedPlayerIds: string[];
  checkedInPlayerIds: string[];
  submissions: QuestSubmission[];
  winner?: QuestWinner;
  isPreviewSample: boolean;
  approvalNote?: string;
}

export interface PlayerCoupon {
  id: string;
  code: string;
  ownerId: string;
  ownerName: string;
  questId: string;
  questTitle: string;
  shopId: string;
  shopName: string;
  kind: 'winner' | 'checkin';
  title: string;
  details: string;
  status: CouponStatus;
  issuedAt: string;
  expiresAt: string;
  redeemedAt?: string;
  lastError?: string;
  isPreviewSample: boolean;
}

export interface QuestReport {
  id: string;
  questId: string;
  questTitle: string;
  shopName: string;
  reporterName: string;
  reason: string;
  details: string;
  createdAt: string;
  status: ReportStatus;
  isPreviewSample: boolean;
}

export interface PartnerRequest {
  id: string;
  businessName: string;
  neighborhood: string;
  address: string;
  ownerName: string;
  email: string;
  note: string;
  submittedAt: string;
  status: PartnerRequestStatus;
  isPreviewSample: boolean;
}

export interface BillingActivityRecord {
  id: string;
  shopName: string;
  planName: string;
  invoiceDate: string;
  periodLabel: string;
  amountLabel: string;
  status: 'paid' | 'upcoming' | 'pending';
  referenceCode: string;
  isPreviewSample: boolean;
}

export interface AppState {
  currentUser: UserAccount | null;
  shops: PartnerShop[];
  quests: Quest[];
  coupons: PlayerCoupon[];
  reports: QuestReport[];
  partnerRequests: PartnerRequest[];
  billingRecords: BillingActivityRecord[];
  playerLocation: {
    x: number;
    y: number;
    label: string;
  } | null;
  simulateCouponSaveFailure: boolean;
}
