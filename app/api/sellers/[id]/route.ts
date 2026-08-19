// GET /api/sellers/:id — architecture.md §5.4. BUYER, PM, or the profile owner.
// Response is flattened to match components/lib/types.ts `SellerProfile & { userId, assets? }`.
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { ASSET_LIST_SELLER_BRIEF, publicAssetWhere, toAssetDto } from "@/lib/assets/query";

type Params = { id: string };

export const GET = withGuard<Params>(
  async (_req, { params, session }) => {
    const user = await db.user.findUnique({
      where: { id: params.id },
      select: { id: true, name: true, status: true, role: true, sellerProfile: true },
    });

    if (!user || user.role !== "SELLER" || !user.sellerProfile) {
      throw new ApiError(404, "NOT_FOUND", "Продавец не найден.");
    }

    const isOwner = session!.user.id === user.id;
    const isPM = session!.user.role === "PLATFORM_MANAGER";

    if (!isOwner && !isPM && session!.user.role !== "BUYER") {
      throw new ApiError(403, "FORBIDDEN", "Недостаточно прав для выполнения действия.");
    }

    if (!isOwner && !isPM && user.status !== "ACTIVE") {
      throw new ApiError(404, "NOT_FOUND", "Продавец не найден.");
    }

    const assetRows = await db.asset.findMany({
      where: { sellerId: user.id, ...publicAssetWhere() },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      include: { seller: ASSET_LIST_SELLER_BRIEF },
    });

    return ok({
      ...user.sellerProfile,
      accountStatus: user.status,
      assets: assetRows.map(toAssetDto),
    });
  },
  { roles: ["SELLER", "BUYER", "PLATFORM_MANAGER"] }
);
