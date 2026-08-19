// architecture.md §5.3 — Asset CRUD + listing filters.
import { z } from "zod";
import { AssetStatus, AssetType, DealType, Industry, Region } from "@prisma/client";

const assetObjectSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    summary: z.string().trim().max(500).optional().nullable(),
    description: z.string().trim().min(1).max(10000),
    type: z.nativeEnum(AssetType).optional(),
    dealType: z.nativeEnum(DealType).optional(),
    industry: z.nativeEnum(Industry),
    region: z.nativeEnum(Region),
    location: z.string().trim().max(200).optional().nullable(),
    currency: z.string().trim().max(10).optional(),
    askingPrice: z.coerce.number().int().min(0),
    revenue: z.coerce.number().int().optional().nullable(),
    ebitda: z.coerce.number().int().optional().nullable(),
    employeeCount: z.coerce.number().int().min(0).optional().nullable(),
    foundedYear: z.coerce.number().int().min(1800).max(2100).optional().nullable(),
  })
  .strict();

/** POST /api/assets — status is restricted to DRAFT|ACTIVE at creation time (§5.3). */
export const assetCreateSchema = assetObjectSchema.extend({
  status: z.enum(["DRAFT", "ACTIVE"]).optional(),
});
export type AssetCreateInput = z.infer<typeof assetCreateSchema>;

/** PATCH /api/assets/:id — every field optional, full AssetStatus range allowed. */
export const assetUpdateSchema = assetObjectSchema.partial().extend({
  status: z.nativeEnum(AssetStatus).optional(),
});
export type AssetUpdateInput = z.infer<typeof assetUpdateSchema>;

export const ASSET_INDUSTRY_VALUES = Object.values(Industry);
export const ASSET_REGION_VALUES = Object.values(Region);
export const ASSET_STATUS_VALUES = Object.values(AssetStatus);
export const ASSET_TYPE_VALUES = Object.values(AssetType);
export const ASSET_DEAL_TYPE_VALUES = Object.values(DealType);

export const ASSET_SORT_VALUES = ["newest", "price_asc", "price_desc", "revenue_desc"] as const;
export type AssetSort = (typeof ASSET_SORT_VALUES)[number];
