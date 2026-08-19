// GET/PATCH /api/sellers/me — architecture.md §5.4. SELLER (GET works while SUSPENDED).
import { NextRequest } from "next/server";
import { AssetStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/validation/common";
import { sellerProfileUpdateSchema } from "@/lib/validation/auth";

export const GET = withGuard(
  async (_req, { session }) => {
    const profile = await db.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!profile) {
      throw new ApiError(404, "NOT_FOUND", "Профиль продавца не найден.");
    }

    const grouped = await db.asset.groupBy({
      by: ["status"],
      where: { sellerId: session!.user.id },
      _count: { _all: true },
    });
    const assetCounts: Record<AssetStatus, number> = {
      DRAFT: 0,
      ACTIVE: 0,
      PENDING: 0,
      SOLD: 0,
      ARCHIVED: 0,
    };
    for (const row of grouped) {
      assetCounts[row.status] = row._count._all;
    }

    // Flattened to match components/lib/types.ts SellerProfile (frontend fetches this
    // directly as SellerProfile, with assetCounts merged in as an optional extra field).
    return ok({ ...profile, assetCounts });
  },
  { roles: ["SELLER"] }
);

export const PATCH = withGuard(
  async (req: NextRequest, { session }) => {
    const body = await parseJsonBody(req, sellerProfileUpdateSchema);

    const existing = await db.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!existing) {
      throw new ApiError(404, "NOT_FOUND", "Профиль продавца не найден.");
    }

    const updated = await db.sellerProfile.update({
      where: { userId: session!.user.id },
      data: {
        ...(body.companyName !== undefined ? { companyName: body.companyName } : {}),
        ...(body.contactName !== undefined ? { contactName: body.contactName } : {}),
        ...(body.headline !== undefined ? { headline: body.headline } : {}),
        ...(body.bio !== undefined ? { bio: body.bio } : {}),
        ...(body.website !== undefined ? { website: body.website } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.region !== undefined ? { region: body.region } : {}),
        ...(body.primaryIndustry !== undefined ? { primaryIndustry: body.primaryIndustry } : {}),
        // isVerified is intentionally never accepted here — sellerProfileUpdateSchema
        // has no such field, so a request containing it fails validation (400)
        // before reaching this handler (architecture.md §5.4).
      },
    });

    return ok(updated);
  },
  { roles: ["SELLER"], requireActiveStatus: true }
);
