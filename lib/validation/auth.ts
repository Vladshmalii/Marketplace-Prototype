// architecture.md §5.2 — auth endpoints.
import { z } from "zod";
import { BuyerType, Industry, Region } from "@prisma/client";

export const loginSchema = z
  .object({
    email: z.string().trim().email().max(255),
    password: z.string().min(1).max(200),
  })
  .strict();
export type LoginInput = z.infer<typeof loginSchema>;

const sellerProfileObjectSchema = z
  .object({
    companyName: z.string().trim().min(1).max(160),
    contactName: z.string().trim().min(1).max(160),
    headline: z.string().trim().max(160).optional().nullable(),
    bio: z.string().trim().max(10000).optional().nullable(),
    website: z.string().trim().max(300).optional().nullable(),
    phone: z.string().trim().max(50).optional().nullable(),
    region: z.nativeEnum(Region).optional().nullable(),
    primaryIndustry: z.nativeEnum(Industry).optional().nullable(),
  })
  .strict();
/** Used at registration: all required fields must be present. */
export const sellerProfileInputSchema = sellerProfileObjectSchema;
export type SellerProfileInput = z.infer<typeof sellerProfileInputSchema>;
/** Used by PATCH /api/sellers/me: every field optional, `isVerified` intentionally excluded. */
export const sellerProfileUpdateSchema = sellerProfileObjectSchema.partial();
export type SellerProfileUpdateInput = z.infer<typeof sellerProfileUpdateSchema>;

const buyerProfileObjectSchema = z
  .object({
    displayName: z.string().trim().min(1).max(160),
    contactName: z.string().trim().min(1).max(160),
    headline: z.string().trim().max(160).optional().nullable(),
    bio: z.string().trim().max(10000).optional().nullable(),
    website: z.string().trim().max(300).optional().nullable(),
    phone: z.string().trim().max(50).optional().nullable(),
    buyerType: z.nativeEnum(BuyerType).optional(),
    checkSizeMin: z.coerce.number().int().min(0).optional(),
    checkSizeMax: z.coerce.number().int().min(0),
    currency: z.string().trim().max(10).optional(),
    acquisitionTimeline: z.string().trim().max(160).optional().nullable(),
    isPublic: z.boolean().optional(),
    industries: z.array(z.nativeEnum(Industry)).max(50).optional(),
    regions: z.array(z.nativeEnum(Region)).max(50).optional(),
  })
  .strict();
/** Used at registration: `checkSizeMax` is required, min<=max is enforced. */
export const buyerProfileInputSchema = buyerProfileObjectSchema.refine(
  (data) => (data.checkSizeMin ?? 0) <= data.checkSizeMax,
  { message: "checkSizeMin не может быть больше checkSizeMax.", path: ["checkSizeMin"] }
);
export type BuyerProfileInput = z.infer<typeof buyerProfileObjectSchema>;
/**
 * Used by PATCH /api/buyers/me: every field optional. The min<=max range check is
 * done in the route handler after merging with the existing profile, since either
 * bound may be omitted from the patch.
 */
export const buyerProfileUpdateSchema = buyerProfileObjectSchema.partial();
export type BuyerProfileUpdateInput = z.infer<typeof buyerProfileUpdateSchema>;

export const registerSchema = z
  .object({
    email: z.string().trim().email().max(255),
    password: z.string().min(8).max(72),
    name: z.string().trim().min(1).max(160),
    role: z.enum(["SELLER", "BUYER"]),
    profile: z.record(z.string(), z.unknown()),
  })
  .strict();
export type RegisterInput = z.infer<typeof registerSchema>;
