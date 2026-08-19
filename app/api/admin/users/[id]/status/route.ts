// PATCH /api/admin/users/:id/status — architecture.md §5.7 + §8 risk #7.
// Single entry point for suspend/reinstate/remove. Forbidden: changing one's own
// status or any PLATFORM_MANAGER's status; restoring a REMOVED account (409).
import { NextRequest } from "next/server";
import { AuditAction } from "@prisma/client";
import { db } from "@/lib/db";
import { SAFE_USER_SELECT, withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/validation/common";
import { userStatusUpdateSchema } from "@/lib/validation/admin";

type Params = { id: string };

export const PATCH = withGuard<Params>(
  async (req: NextRequest, { params, session }) => {
    const body = await parseJsonBody(req, userStatusUpdateSchema);
    const actor = session!.user;

    const target = await db.user.findUnique({ where: { id: params.id }, select: SAFE_USER_SELECT });
    if (!target) {
      throw new ApiError(404, "NOT_FOUND", "Пользователь не найден.");
    }

    if (target.id === actor.id) {
      throw new ApiError(403, "FORBIDDEN", "Нельзя изменить собственный статус.");
    }
    if (target.role === "PLATFORM_MANAGER") {
      throw new ApiError(403, "FORBIDDEN", "Нельзя изменить статус другого Platform Manager.");
    }

    if (target.status === body.status) {
      // No-op: nothing changed, nothing to audit.
      return ok(target);
    }

    if (target.status === "REMOVED") {
      throw new ApiError(409, "CONFLICT", "Невозможно восстановить удалённого пользователя.");
    }

    const action: AuditAction =
      body.status === "REMOVED"
        ? "USER_REMOVED"
        : body.status === "SUSPENDED"
          ? "USER_SUSPENDED"
          : "USER_REINSTATED";

    const updated = await db.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: target.id },
        data: { status: body.status },
        select: SAFE_USER_SELECT,
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action,
          targetType: "USER",
          targetId: target.id,
          note: body.note ?? null,
          previousValue: target.status,
          newValue: body.status,
        },
      });
      return user;
    });

    return ok(updated);
  },
  { roles: ["PLATFORM_MANAGER"], requireActiveStatus: true }
);
