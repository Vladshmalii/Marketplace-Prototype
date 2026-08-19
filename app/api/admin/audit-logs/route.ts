// GET /api/admin/audit-logs — architecture.md §5.7. PLATFORM_MANAGER + ACTIVE.
import { NextRequest } from "next/server";
import { AuditTargetType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parsePagination } from "@/lib/validation/common";

const TARGET_TYPE_VALUES = Object.values(AuditTargetType);

export const GET = withGuard(
  async (req: NextRequest) => {
    const searchParams = req.nextUrl.searchParams;
    const pagination = parsePagination(searchParams);

    const targetTypeRaw = searchParams.get("targetType") ?? undefined;
    if (targetTypeRaw && !(TARGET_TYPE_VALUES as string[]).includes(targetTypeRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "targetType".');
    }
    const targetId = searchParams.get("targetId") ?? undefined;
    const actorId = searchParams.get("actorId") ?? undefined;

    const where: Prisma.AuditLogWhereInput = {
      ...(targetTypeRaw ? { targetType: targetTypeRaw as AuditTargetType } : {}),
      ...(targetId ? { targetId } : {}),
      ...(actorId ? { actorId } : {}),
    };

    const [items, total] = await Promise.all([
      db.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: pagination.skip,
        take: pagination.take,
        include: { actor: { select: { id: true, name: true, email: true } } },
      }),
      db.auditLog.count({ where }),
    ]);

    return ok({ items, total, page: pagination.page, pageSize: pagination.pageSize });
  },
  { roles: ["PLATFORM_MANAGER"], requireActiveStatus: true }
);
