// GET /api/buyers — architecture.md §5.5. SELLER, PLATFORM_MANAGER.
// Returns BuyerProfile rows flattened with `userId` (matches components/lib/types.ts
// `BuyerProfile & { userId }`, consumed directly by <BuyerCard>).
import { NextRequest } from "next/server";
import { AccountStatus, BuyerType, Industry, Prisma, Region } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parseEnumListParam, parseIntParam, parsePagination } from "@/lib/validation/common";

const INDUSTRY_VALUES = Object.values(Industry);
const REGION_VALUES = Object.values(Region);
const BUYER_TYPE_VALUES = Object.values(BuyerType);
const ACCOUNT_STATUS_VALUES = Object.values(AccountStatus);

export const GET = withGuard(
  async (req: NextRequest, { session }) => {
    const searchParams = req.nextUrl.searchParams;
    const pagination = parsePagination(searchParams);
    const isPM = session!.user.role === "PLATFORM_MANAGER";

    const q = searchParams.get("q")?.trim() || undefined;
    const industries = parseEnumListParam(searchParams, "industry", INDUSTRY_VALUES);
    const regions = parseEnumListParam(searchParams, "region", REGION_VALUES);

    const buyerTypeRaw = searchParams.get("buyerType") ?? undefined;
    if (buyerTypeRaw && !(BUYER_TYPE_VALUES as string[]).includes(buyerTypeRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "buyerType".');
    }

    const accountStatusRaw = searchParams.get("accountStatus") ?? undefined;
    if (accountStatusRaw && !(ACCOUNT_STATUS_VALUES as string[]).includes(accountStatusRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "accountStatus".');
    }

    const checkSizeMin = parseIntParam(searchParams, "checkSizeMin");
    const checkSizeMax = parseIntParam(searchParams, "checkSizeMax");

    const where: Prisma.BuyerProfileWhereInput = {};
    if (!isPM) {
      // architecture.md §5.5: SELLER only sees isPublic=true, ACTIVE buyers.
      where.isPublic = true;
      where.user = { status: "ACTIVE" };
    } else if (accountStatusRaw) {
      where.user = { status: accountStatusRaw as AccountStatus };
    }

    if (buyerTypeRaw) where.buyerType = buyerTypeRaw as BuyerType;
    if (industries?.length) where.industries = { some: { industry: { in: industries } } };
    if (regions?.length) where.regions = { some: { region: { in: regions } } };
    // architecture.md §5.5: interval overlap — profile.checkSizeMax >= query.checkSizeMin
    // AND profile.checkSizeMin <= query.checkSizeMax.
    if (checkSizeMin !== undefined) where.checkSizeMax = { gte: checkSizeMin };
    if (checkSizeMax !== undefined) where.checkSizeMin = { lte: checkSizeMax };

    if (q) {
      where.OR = [
        { displayName: { contains: q } },
        { headline: { contains: q } },
        { bio: { contains: q } },
        { user: { name: { contains: q } } },
      ];
    }

    const [rows, total] = await Promise.all([
      db.buyerProfile.findMany({
        where,
        include: { industries: true, regions: true, user: { select: { status: true } } },
        orderBy: { createdAt: "desc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      db.buyerProfile.count({ where }),
    ]);

    const items = rows.map(({ user, ...profile }) => ({ ...profile, accountStatus: user.status }));

    return ok({ items, total, page: pagination.page, pageSize: pagination.pageSize });
  },
  { roles: ["SELLER", "PLATFORM_MANAGER"] }
);
