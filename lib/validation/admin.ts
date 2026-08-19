// architecture.md §5.7 — Platform Manager endpoints.
import { z } from "zod";
import { AccountStatus, AssetStatus, AuditTargetType } from "@prisma/client";

export const userStatusUpdateSchema = z
  .object({
    status: z.nativeEnum(AccountStatus),
    note: z.string().trim().max(1000).optional().nullable(),
  })
  .strict();
export type UserStatusUpdateInput = z.infer<typeof userStatusUpdateSchema>;

export const assetStatusUpdateSchema = z
  .object({
    status: z.nativeEnum(AssetStatus),
    note: z.string().trim().max(1000).optional().nullable(),
  })
  .strict();
export type AssetStatusUpdateInput = z.infer<typeof assetStatusUpdateSchema>;

export const AUDIT_TARGET_TYPE_VALUES = Object.values(AuditTargetType);
