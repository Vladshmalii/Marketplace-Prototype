// architecture.md §5.4 — seller directory query params.
import { z } from "zod";
import { AccountStatus, Industry, Region } from "@prisma/client";

export const sellerListQuerySchema = z
  .object({
    q: z.string().trim().max(160).optional(),
    industry: z.nativeEnum(Industry).optional(),
    region: z.nativeEnum(Region).optional(),
    isVerified: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => (v === undefined ? undefined : v === "true")),
    accountStatus: z.nativeEnum(AccountStatus).optional(),
  })
  .strict();
export type SellerListQuery = z.infer<typeof sellerListQuerySchema>;
