// GET /api/auth/me — architecture.md §5.2. Authenticated, including SUSPENDED.
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ok } from "@/lib/api/response";

export const GET = withGuard(async (_req, { session }) => {
  const user = session!.user;

  const profile =
    user.role === "SELLER"
      ? await db.sellerProfile.findUnique({ where: { userId: user.id } })
      : user.role === "BUYER"
        ? await db.buyerProfile.findUnique({
            where: { userId: user.id },
            include: { industries: true, regions: true },
          })
        : null;

  return ok({ user, profile });
});
