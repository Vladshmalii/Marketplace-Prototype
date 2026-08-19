// GET /api/assets/mine — architecture.md §5.3. SELLER (including SUSPENDED, read-only).
import { NextRequest } from "next/server";
import { AssetStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parsePagination } from "@/lib/validation/common";
import { ASSET_STATUS_VALUES } from "@/lib/validation/asset";

export const GET = withGuard(
  async (req: NextRequest, { session }) => {
    const searchParams = req.nextUrl.searchParams;
    const pagination = parsePagination(searchParams);

    const statusRaw = searchParams.get("status") ?? undefined;
    if (statusRaw && !(ASSET_STATUS_VALUES as string[]).includes(statusRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "status".', {
        status: statusRaw,
      });
    }

    const where = {
      sellerId: session!.user.id,
      ...(statusRaw ? { status: statusRaw as AssetStatus } : {}),
    };

    const [items, total] = await Promise.all([
      db.asset.findMany({
        where,
        orderBy: [{ createdAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take,
      }),
      db.asset.count({ where }),
    ]);

    return ok({ items, total, page: pagination.page, pageSize: pagination.pageSize });
  },
  { roles: ["SELLER"] }
);
