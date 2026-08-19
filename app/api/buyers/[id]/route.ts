// GET /api/buyers/:id — architecture.md §5.5. SELLER, PM, or the profile owner.
// Response is flattened to match components/lib/types.ts `BuyerProfile & { userId }`.
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";

type Params = { id: string };

export const GET = withGuard<Params>(
  async (_req, { params, session }) => {
    const user = await db.user.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        status: true,
        role: true,
        buyerProfile: { include: { industries: true, regions: true } },
      },
    });

    if (!user || user.role !== "BUYER" || !user.buyerProfile) {
      throw new ApiError(404, "NOT_FOUND", "Покупатель не найден.");
    }

    const isOwner = session!.user.id === user.id;
    const isPM = session!.user.role === "PLATFORM_MANAGER";

    if (!isOwner && !isPM && session!.user.role !== "SELLER") {
      throw new ApiError(403, "FORBIDDEN", "Недостаточно прав для выполнения действия.");
    }

    if (!isOwner && !isPM && (user.status !== "ACTIVE" || !user.buyerProfile.isPublic)) {
      throw new ApiError(404, "NOT_FOUND", "Покупатель не найден.");
    }

    return ok({ ...user.buyerProfile, accountStatus: user.status });
  },
  { roles: ["SELLER", "BUYER", "PLATFORM_MANAGER"] }
);
