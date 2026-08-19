// PATCH /api/admin/assets/:id/status — architecture.md §5.7. PLATFORM_MANAGER + ACTIVE.
// Administrative override: PM may set any AssetStatus regardless of the seller-driven
// lifecycle in §2.4 (e.g. unpublish/restore). publishedAt is still only stamped once,
// on the first transition into ACTIVE (§8 risk #6).
import { NextRequest } from "next/server";
import { AuditAction } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/validation/common";
import { assetStatusUpdateSchema } from "@/lib/validation/admin";

type Params = { id: string };

export const PATCH = withGuard<Params>(
  async (req: NextRequest, { params, session }) => {
    const body = await parseJsonBody(req, assetStatusUpdateSchema);
    const actor = session!.user;

    const asset = await db.asset.findUnique({ where: { id: params.id } });
    if (!asset) {
      throw new ApiError(404, "NOT_FOUND", "Актив не найден.");
    }

    if (asset.status === body.status) {
      return ok(asset);
    }

    const publishedAt =
      body.status === "ACTIVE" && !asset.publishedAt ? new Date() : asset.publishedAt;

    const action: AuditAction = body.status === "ARCHIVED" ? "ASSET_ARCHIVED" : "ASSET_STATUS_CHANGED";

    const updated = await db.$transaction(async (tx) => {
      const updatedAsset = await tx.asset.update({
        where: { id: asset.id },
        data: { status: body.status, publishedAt },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action,
          targetType: "ASSET",
          targetId: asset.id,
          note: body.note ?? null,
          previousValue: asset.status,
          newValue: body.status,
        },
      });
      return updatedAsset;
    });

    return ok(updated);
  },
  { roles: ["PLATFORM_MANAGER"], requireActiveStatus: true }
);
