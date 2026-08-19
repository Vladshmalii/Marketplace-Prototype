// architecture.md §5.5 — buyer directory query params.
import { z } from "zod";
import { BuyerType, Industry, Region } from "@prisma/client";

export const buyerListQuerySchema = z
  .object({
    q: z.string().trim().max(160).optional(),
    buyerType: z.nativeEnum(BuyerType).optional(),
    checkSizeMin: z.coerce.number().int().min(0).optional(),
    checkSizeMax: z.coerce.number().int().min(0).optional(),
  })
  .strict();
export type BuyerListQuery = z.infer<typeof buyerListQuerySchema>;

export const BUYER_INDUSTRY_VALUES = Object.values(Industry);
export const BUYER_REGION_VALUES = Object.values(Region);
