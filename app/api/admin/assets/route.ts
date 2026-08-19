// GET /api/admin/assets — architecture.md §5.7. PLATFORM_MANAGER + ACTIVE.
// All statuses, all sellers, no public-visibility constraint.
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ok } from "@/lib/api/response";
import { parsePagination } from "@/lib/validation/common";
import {
  ASSET_LIST_SELLER_BRIEF,
  assetFiltersToWhere,
  assetSortToOrderBy,
  parseAssetListQuery,
  toAssetDto,
} from "@/lib/assets/query";

export const GET = withGuard(
  async (req: NextRequest) => {
    const searchParams = req.nextUrl.searchParams;
    const filters = parseAssetListQuery(searchParams);
    const pagination = parsePagination(searchParams);

    const where = {
      ...assetFiltersToWhere(filters),
      ...(filters.status ? { status: filters.status } : {}),
    };

    const [rows, total] = await Promise.all([
      db.asset.findMany({
        where,
        orderBy: assetSortToOrderBy(filters.sort),
        skip: pagination.skip,
        take: pagination.take,
        include: { seller: ASSET_LIST_SELLER_BRIEF },
      }),
      db.asset.count({ where }),
    ]);

    const items = rows.map(toAssetDto);
    return ok({ items, total, page: pagination.page, pageSize: pagination.pageSize });
  },
  { roles: ["PLATFORM_MANAGER"], requireActiveStatus: true }
);
