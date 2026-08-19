// GET/PATCH /api/buyers/me — architecture.md §5.5. BUYER (GET works while SUSPENDED).
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/validation/common";
import { buyerProfileUpdateSchema } from "@/lib/validation/auth";

export const GET = withGuard(
  async (_req, { session }) => {
    const profile = await db.buyerProfile.findUnique({
      where: { userId: session!.user.id },
      include: { industries: true, regions: true },
    });
    if (!profile) {
      throw new ApiError(404, "NOT_FOUND", "Профиль покупателя не найден.");
    }
    return ok(profile);
  },
  { roles: ["BUYER"] }
);

export const PATCH = withGuard(
  async (req: NextRequest, { session }) => {
    const body = await parseJsonBody(req, buyerProfileUpdateSchema);

    const existing = await db.buyerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!existing) {
      throw new ApiError(404, "NOT_FOUND", "Профиль покупателя не найден.");
    }

    const nextCheckSizeMin = body.checkSizeMin ?? existing.checkSizeMin;
    const nextCheckSizeMax = body.checkSizeMax ?? existing.checkSizeMax;
    if (nextCheckSizeMin > nextCheckSizeMax) {
      throw new ApiError(400, "VALIDATION_ERROR", "checkSizeMin не может быть больше checkSizeMax.", {
        checkSizeMin: ["must be <= checkSizeMax"],
      });
    }

    // architecture.md §8 risk #4: SQLite has no createMany({skipDuplicates}); replace
    // the whole interest set with deleteMany + create inside a single transaction.
    const updated = await db.$transaction(async (tx) => {
      await tx.buyerProfile.update({
        where: { userId: session!.user.id },
        data: {
          ...(body.displayName !== undefined ? { displayName: body.displayName } : {}),
          ...(body.contactName !== undefined ? { contactName: body.contactName } : {}),
          ...(body.headline !== undefined ? { headline: body.headline } : {}),
          ...(body.bio !== undefined ? { bio: body.bio } : {}),
          ...(body.website !== undefined ? { website: body.website } : {}),
          ...(body.phone !== undefined ? { phone: body.phone } : {}),
          ...(body.buyerType !== undefined ? { buyerType: body.buyerType } : {}),
          ...(body.checkSizeMin !== undefined ? { checkSizeMin: body.checkSizeMin } : {}),
          ...(body.checkSizeMax !== undefined ? { checkSizeMax: body.checkSizeMax } : {}),
          ...(body.currency !== undefined ? { currency: body.currency } : {}),
          ...(body.acquisitionTimeline !== undefined ? { acquisitionTimeline: body.acquisitionTimeline } : {}),
          ...(body.isPublic !== undefined ? { isPublic: body.isPublic } : {}),
        },
      });

      if (body.industries !== undefined) {
        await tx.buyerIndustryInterest.deleteMany({ where: { buyerProfileId: existing.id } });
        const uniqueIndustries = Array.from(new Set(body.industries));
        if (uniqueIndustries.length > 0) {
          await tx.buyerIndustryInterest.createMany({
            data: uniqueIndustries.map((industry) => ({ buyerProfileId: existing.id, industry })),
          });
        }
      }

      if (body.regions !== undefined) {
        await tx.buyerRegionInterest.deleteMany({ where: { buyerProfileId: existing.id } });
        const uniqueRegions = Array.from(new Set(body.regions));
        if (uniqueRegions.length > 0) {
          await tx.buyerRegionInterest.createMany({
            data: uniqueRegions.map((region) => ({ buyerProfileId: existing.id, region })),
          });
        }
      }

      return tx.buyerProfile.findUnique({
        where: { userId: session!.user.id },
        include: { industries: true, regions: true },
      });
    });

    return ok(updated);
  },
  { roles: ["BUYER"], requireActiveStatus: true }
);
