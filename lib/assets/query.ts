// Shared Asset listing helpers used by GET /api/assets, /api/assets/mine and
// /api/admin/assets. Keeping filter parsing here (rather than duplicated per route)
// means the public-visibility rule (architecture.md §8 risk #2) can't be forgotten
// in one of the three call sites — each route still explicitly composes its own
// base `where` (public/mine/admin) and merges it with the filters below.
import { Prisma, AssetStatus, AssetType, DealType, Industry, Region } from "@prisma/client";
import { ApiError } from "@/lib/api/response";
import { parseEnumListParam, parseIntParam } from "@/lib/validation/common";
import {
  ASSET_DEAL_TYPE_VALUES,
  ASSET_INDUSTRY_VALUES,
  ASSET_REGION_VALUES,
  ASSET_SORT_VALUES,
  ASSET_STATUS_VALUES,
  ASSET_TYPE_VALUES,
  type AssetSort,
} from "@/lib/validation/asset";

export interface AssetListFilters {
  q?: string;
  industry?: Industry[];
  region?: Region[];
  type?: AssetType;
  dealType?: DealType;
  priceMin?: number;
  priceMax?: number;
  revenueMin?: number;
  ebitdaMin?: number;
  status?: AssetStatus;
  sellerId?: string;
  sort: AssetSort;
}

export function parseAssetListQuery(searchParams: URLSearchParams): AssetListFilters {
  const q = searchParams.get("q")?.trim() || undefined;
  const industry = parseEnumListParam(searchParams, "industry", ASSET_INDUSTRY_VALUES);
  const region = parseEnumListParam(searchParams, "region", ASSET_REGION_VALUES);

  const typeRaw = searchParams.get("type") ?? undefined;
  if (typeRaw && !(ASSET_TYPE_VALUES as string[]).includes(typeRaw)) {
    throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "type".', { type: typeRaw });
  }

  const dealTypeRaw = searchParams.get("dealType") ?? undefined;
  if (dealTypeRaw && !(ASSET_DEAL_TYPE_VALUES as string[]).includes(dealTypeRaw)) {
    throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "dealType".', {
      dealType: dealTypeRaw,
    });
  }

  const statusRaw = searchParams.get("status") ?? undefined;
  if (statusRaw && !(ASSET_STATUS_VALUES as string[]).includes(statusRaw)) {
    throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "status".', {
      status: statusRaw,
    });
  }

  const sortRaw = searchParams.get("sort") ?? "newest";
  if (!(ASSET_SORT_VALUES as readonly string[]).includes(sortRaw)) {
    throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "sort".', { sort: sortRaw });
  }

  return {
    q,
    industry,
    region,
    type: typeRaw as AssetType | undefined,
    dealType: dealTypeRaw as DealType | undefined,
    priceMin: parseIntParam(searchParams, "priceMin"),
    priceMax: parseIntParam(searchParams, "priceMax"),
    revenueMin: parseIntParam(searchParams, "revenueMin"),
    ebitdaMin: parseIntParam(searchParams, "ebitdaMin"),
    status: statusRaw as AssetStatus | undefined,
    sellerId: searchParams.get("sellerId") || undefined,
    sort: sortRaw as AssetSort,
  };
}

/**
 * Turns the parsed filters into a Prisma where fragment. Deliberately excludes
 * `status`/`sellerId` visibility semantics — those depend on who is asking and are
 * merged in by the caller (see `publicAssetWhere`).
 */
export function assetFiltersToWhere(filters: AssetListFilters): Prisma.AssetWhereInput {
  const where: Prisma.AssetWhereInput = {};

  // architecture.md §7.6: SQLite `contains` has no case-insensitive mode; the
  // prototype accepts case-sensitive matching uniformly across assets/buyers/sellers.
  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q } },
      { summary: { contains: filters.q } },
      { description: { contains: filters.q } },
    ];
  }
  if (filters.industry?.length) where.industry = { in: filters.industry };
  if (filters.region?.length) where.region = { in: filters.region };
  if (filters.type) where.type = filters.type;
  if (filters.dealType) where.dealType = filters.dealType;
  if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
    where.askingPrice = {
      ...(filters.priceMin !== undefined ? { gte: filters.priceMin } : {}),
      ...(filters.priceMax !== undefined ? { lte: filters.priceMax } : {}),
    };
  }
  if (filters.revenueMin !== undefined) where.revenue = { gte: filters.revenueMin };
  if (filters.ebitdaMin !== undefined) where.ebitda = { gte: filters.ebitdaMin };
  if (filters.sellerId) where.sellerId = filters.sellerId;

  return where;
}

export function assetSortToOrderBy(sort: AssetSort): Prisma.AssetOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ askingPrice: "asc" }];
    case "price_desc":
      return [{ askingPrice: "desc" }];
    case "revenue_desc":
      return [{ revenue: "desc" }];
    case "newest":
    default:
      return [{ publishedAt: "desc" }, { createdAt: "desc" }];
  }
}

export const PUBLIC_ASSET_STATUSES: AssetStatus[] = [
  AssetStatus.ACTIVE,
  AssetStatus.PENDING,
  AssetStatus.SOLD,
];

/**
 * architecture.md §8 risk #2: public asset visibility must exclude ARCHIVED/DRAFT
 * assets AND assets whose seller is SUSPENDED/REMOVED. Always spread this into the
 * `where` of every publicly reachable asset query.
 */
export function publicAssetWhere(): Prisma.AssetWhereInput {
  return {
    status: { in: PUBLIC_ASSET_STATUSES },
    seller: { status: "ACTIVE" },
  };
}

/**
 * Valid Asset.status transitions, driven by a seller/PM PATCH (architecture.md §2.4:
 * "Из любого состояния → ARCHIVED"; "ARCHIVED → ACTIVE разрешён"). Kept in sync with
 * the frontend's `nextAssetStatuses` (components/lib/enums.ts) so the UI's status
 * buttons never trigger a spurious 409.
 */
export const ASSET_STATUS_TRANSITIONS: Record<AssetStatus, AssetStatus[]> = {
  DRAFT: [AssetStatus.ACTIVE, AssetStatus.ARCHIVED],
  ACTIVE: [AssetStatus.PENDING, AssetStatus.SOLD, AssetStatus.ARCHIVED],
  PENDING: [AssetStatus.ACTIVE, AssetStatus.SOLD, AssetStatus.ARCHIVED],
  SOLD: [AssetStatus.ARCHIVED],
  ARCHIVED: [AssetStatus.ACTIVE],
};

export const ASSET_LIST_SELLER_BRIEF = {
  select: {
    id: true,
    name: true,
    status: true,
    sellerProfile: {
      select: { companyName: true, isVerified: true, region: true },
    },
  },
} as const;

/** Prisma payload shape produced by `include: { seller: ASSET_LIST_SELLER_BRIEF }`. */
export type AssetWithSellerBrief = Prisma.AssetGetPayload<{
  include: { seller: typeof ASSET_LIST_SELLER_BRIEF };
}>;

/**
 * Flattens the nested `seller.sellerProfile` payload into the flat `SellerSummary`
 * shape the frontend contract expects on `Asset.seller` (components/lib/types.ts):
 * `{ id, userId, companyName, isVerified, region }`.
 */
export function toAssetDto(asset: AssetWithSellerBrief) {
  const { seller, ...rest } = asset;
  return {
    ...rest,
    seller: seller
      ? {
          id: seller.id,
          userId: seller.id,
          companyName: seller.sellerProfile?.companyName ?? null,
          isVerified: seller.sellerProfile?.isVerified ?? false,
          region: seller.sellerProfile?.region ?? null,
        }
      : null,
  };
}
