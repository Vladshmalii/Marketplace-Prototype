// GET /api/sellers — architecture.md §5.4. BUYER, PLATFORM_MANAGER.
// Returns SellerProfile rows flattened with `userId` (matches components/lib/types.ts
// `SellerProfile & { userId }`, consumed directly by <SellerCard>).
import { NextRequest } from "next/server";
import { AccountStatus, Industry, Prisma, Region } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parsePagination } from "@/lib/validation/common";

const INDUSTRY_VALUES = Object.values(Industry);
const REGION_VALUES = Object.values(Region);
const ACCOUNT_STATUS_VALUES = Object.values(AccountStatus);

export const GET = withGuard(
  async (req: NextRequest, { session }) => {
    const searchParams = req.nextUrl.searchParams;
    const pagination = parsePagination(searchParams);
    const isPM = session!.user.role === "PLATFORM_MANAGER";

    const q = searchParams.get("q")?.trim() || undefined;

    const industryRaw = searchParams.get("industry") ?? undefined;
    if (industryRaw && !(INDUSTRY_VALUES as string[]).includes(industryRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "industry".');
    }

    const regionRaw = searchParams.get("region") ?? undefined;
    if (regionRaw && !(REGION_VALUES as string[]).includes(regionRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "region".');
    }

    const isVerifiedRaw = searchParams.get("isVerified");
    if (isVerifiedRaw !== null && isVerifiedRaw !== "true" && isVerifiedRaw !== "false") {
      throw new ApiError(400, "VALIDATION_ERROR", 'Параметр "isVerified" должен быть true/false.');
    }

    const accountStatusRaw = searchParams.get("accountStatus") ?? undefined;
    if (accountStatusRaw && !(ACCOUNT_STATUS_VALUES as string[]).includes(accountStatusRaw)) {
      throw new ApiError(400, "VALIDATION_ERROR", 'Некорректное значение параметра "accountStatus".');
    }

    const where: Prisma.SellerProfileWhereInput = {};
    if (!isPM) {
      // BUYER sees only ACTIVE sellers (architecture.md §5.4).
      where.user = { status: "ACTIVE" };
    } else if (accountStatusRaw) {
      where.user = { status: accountStatusRaw as AccountStatus };
    }

    if (industryRaw) where.primaryIndustry = industryRaw as Industry;
    if (regionRaw) where.region = regionRaw as Region;
    if (isVerifiedRaw !== null) where.isVerified = isVerifiedRaw === "true";

    if (q) {
      // architecture.md §7.6: case-sensitive `contains`, uniform across catalogs.
      where.OR = [
        { companyName: { contains: q } },
        { headline: { contains: q } },
        { bio: { contains: q } },
        { user: { name: { contains: q } } },
      ];
    }

    const [rows, total] = await Promise.all([
      db.sellerProfile.findMany({
        where,
        include: { user: { select: { status: true } } },
        orderBy: { createdAt: "desc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      db.sellerProfile.count({ where }),
    ]);

    const items = rows.map(({ user, ...profile }) => ({ ...profile, accountStatus: user.status }));

    return ok({ items, total, page: pagination.page, pageSize: pagination.pageSize });
  },
  { roles: ["BUYER", "PLATFORM_MANAGER"] }
);
