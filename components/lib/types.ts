// Shared frontend types mirroring the API contract (docs/architecture.md §2, §5).
// Kept independent from @prisma/client so client bundles never pull in the Prisma
// runtime; enum values are plain string literal unions matching schema.prisma exactly.

export type Role = "SELLER" | "BUYER" | "PLATFORM_MANAGER";
export type AccountStatus = "ACTIVE" | "SUSPENDED" | "REMOVED";
export type AssetStatus = "DRAFT" | "ACTIVE" | "PENDING" | "SOLD" | "ARCHIVED";
export type AssetType =
  | "OPERATING_BUSINESS"
  | "STARTUP"
  | "EQUITY_STAKE"
  | "REAL_ESTATE"
  | "DEBT_PORTFOLIO"
  | "IP_ASSET";
export type DealType = "FULL_ACQUISITION" | "MAJORITY_STAKE" | "MINORITY_STAKE" | "ASSET_SALE" | "MERGER";
export type Industry =
  | "SAAS"
  | "ECOMMERCE"
  | "MANUFACTURING"
  | "HEALTHCARE"
  | "REAL_ESTATE"
  | "FINTECH"
  | "LOGISTICS"
  | "EDUCATION"
  | "ENERGY"
  | "HOSPITALITY"
  | "MEDIA"
  | "AGRICULTURE"
  | "OTHER";
export type Region = "NORTH_AMERICA" | "LATIN_AMERICA" | "EUROPE" | "MIDDLE_EAST" | "AFRICA" | "ASIA" | "OCEANIA";
export type BuyerType = "INDIVIDUAL" | "STRATEGIC" | "PE_FUND" | "VENTURE_FUND" | "FAMILY_OFFICE" | "SEARCH_FUND";
export type ConversationStatus = "OPEN" | "CLOSED";
export type ConversationInitiator = "BUYER" | "SELLER";
export type AuditAction =
  | "USER_SUSPENDED"
  | "USER_REINSTATED"
  | "USER_REMOVED"
  | "ASSET_STATUS_CHANGED"
  | "ASSET_ARCHIVED";
export type AuditTargetType = "USER" | "ASSET";

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: AccountStatus;
}

export interface SellerProfile {
  id: string;
  userId: string;
  companyName: string;
  contactName: string;
  headline?: string | null;
  bio?: string | null;
  website?: string | null;
  phone?: string | null;
  region?: Region | null;
  primaryIndustry?: Industry | null;
  isVerified: boolean;
  assetCounts?: Record<string, number>;
}

export interface BuyerProfile {
  id: string;
  userId: string;
  displayName: string;
  contactName: string;
  headline?: string | null;
  bio?: string | null;
  website?: string | null;
  phone?: string | null;
  buyerType: BuyerType;
  checkSizeMin: number;
  checkSizeMax: number;
  currency: string;
  acquisitionTimeline?: string | null;
  isPublic: boolean;
  industries?: Array<Industry | { industry: Industry }>;
  regions?: Array<Region | { region: Region }>;
}

export interface SellerSummary {
  id?: string;
  userId?: string;
  companyName?: string;
  isVerified?: boolean;
  region?: Region | null;
}

export interface Asset {
  id: string;
  sellerId: string;
  title: string;
  summary?: string | null;
  description: string;
  type: AssetType;
  dealType: DealType;
  industry: Industry;
  region: Region;
  location?: string | null;
  currency: string;
  askingPrice: number;
  revenue?: number | null;
  ebitda?: number | null;
  employeeCount?: number | null;
  foundedYear?: number | null;
  status: AssetStatus;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  seller?: SellerSummary | null;
}

export interface ListResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ConversationCounterparty {
  id: string;
  name: string;
  role?: Role;
}

export interface ConversationAssetRef {
  id: string;
  title: string;
}

export interface ConversationSummary {
  id: string;
  assetId?: string | null;
  asset?: ConversationAssetRef | null;
  buyerId: string;
  sellerId: string;
  counterparty?: ConversationCounterparty | null;
  initiatedBy: ConversationInitiator;
  status: ConversationStatus;
  lastMessageAt?: string | null;
  lastMessage?: { body: string; senderId: string; createdAt: string } | null;
  unreadCount?: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt?: string | null;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actor?: { id: string; name: string; email?: string } | null;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  note?: string | null;
  previousValue?: string | null;
  newValue?: string | null;
  createdAt: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

/** Normalizes buyer interest arrays, which may arrive either as bare enum values
 * or as join-row objects ({ industry }/{ region }) depending on backend serialization. */
export function normalizeEnumArray<T extends string>(
  items: Array<T | Record<string, T>> | undefined,
  key: string
): T[] {
  if (!items) return [];
  return items.map((item) => (typeof item === "string" ? item : (item as Record<string, T>)[key])).filter(Boolean);
}
