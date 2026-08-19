// GET /api/admin/users — architecture.md §5.7. PLATFORM_MANAGER + ACTIVE.
import { NextRequest } from "next/server";
import { AccountStatus, Prisma, Role } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parsePagination } from "@/lib/validation/common";

const ROLE_VALUES = Object.values(Role);
const STATUS_VALUES = Object.values(AccountStatus);

export const GET = withGuard(
  async (req: NextRequest) => {
    const searchParams = req.nextUrl.searchParams;
    const pagination = parsePagination(searchParams);

    const q = searchParams.get("q")?.trim() || undefined;
    const roleRaw = searchParams.get("role") ?? undefined;
    if (roleRaw && !(ROLE_VALUES as string[]).includes(roleRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "role".');
    }
    const statusRaw = searchParams.get("status") ?? undefined;
    if (statusRaw && !(STATUS_VALUES as string[]).includes(statusRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "status".');
    }

    const where: Prisma.UserWhereInput = {};
    if (roleRaw) where.role = roleRaw as Role;
    if (statusRaw) where.status = statusRaw as AccountStatus;
    if (q) {
      where.OR = [{ email: { contains: q } }, { name: { contains: q } }];
    }

    const [items, total] = await Promise.all([
      db.user.findMany({
        where,
        select: { id: true, email: true, name: true, role: true, status: true, createdAt: true, updatedAt: true },
        orderBy: { createdAt: "desc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      db.user.count({ where }),
    ]);

    return ok({ items, total, page: pagination.page, pageSize: pagination.pageSize });
  },
  { roles: ["PLATFORM_MANAGER"], requireActiveStatus: true }
);
