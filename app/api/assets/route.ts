// GET/POST /api/assets — architecture.md §5.3.
import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ok } from "@/lib/api/response";
import { parsePagination, parseJsonBody } from "@/lib/validation/common";
import { assetCreateSchema } from "@/lib/validation/asset";
import {
  ASSET_LIST_SELLER_BRIEF,
  assetFiltersToWhere,
  assetSortToOrderBy,
  parseAssetListQuery,
  publicAssetWhere,
  toAssetDto,
} from "@/lib/assets/query";

export const GET = withGuard(async (req: NextRequest, { session }) => {
  const searchParams = req.nextUrl.searchParams;
  const filters = parseAssetListQuery(searchParams);
  const pagination = parsePagination(searchParams);

  const baseWhere = assetFiltersToWhere(filters);

  const isPM = session?.user.role === "PLATFORM_MANAGER";
  const isOwnerQuery = !!session && filters.sellerId === session.user.id;

  let where: Prisma.AssetWhereInput;
  if (isPM || isOwnerQuery) {
    // PM sees every status; a seller querying their own sellerId can see their
    // own non-public statuses too (DRAFT/ARCHIVED), per architecture.md §4.2.
    where = { ...baseWhere, ...(filters.status ? { status: filters.status } : {}) };
  } else {
    // Anonymous / browsing-someone-else: always the public set, `status` is ignored
    // entirely (architecture.md §5.3 query table: "аноним игнорирует").
    const pub = publicAssetWhere();
    where = { ...baseWhere, status: pub.status, seller: pub.seller };
  }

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
}, { public: true });

export const POST = withGuard(
  async (req: NextRequest, { session }) => {
    const body = await parseJsonBody(req, assetCreateSchema);
    const status = body.status ?? "DRAFT";

    const asset = await db.asset.create({
      data: {
        sellerId: session!.user.id,
        title: body.title,
        summary: body.summary ?? null,
        description: body.description,
        type: body.type,
        dealType: body.dealType,
        industry: body.industry,
        region: body.region,
        location: body.location ?? null,
        currency: body.currency ?? "USD",
        askingPrice: body.askingPrice,
        revenue: body.revenue ?? null,
        ebitda: body.ebitda ?? null,
        employeeCount: body.employeeCount ?? null,
        foundedYear: body.foundedYear ?? null,
        status,
        publishedAt: status === "ACTIVE" ? new Date() : null,
      },
    });

    return ok(asset, 201);
  },
  { roles: ["SELLER"], requireActiveStatus: true }
);
