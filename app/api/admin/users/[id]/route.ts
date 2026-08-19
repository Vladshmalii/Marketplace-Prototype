// GET /api/admin/users/:id — architecture.md §5.7. PLATFORM_MANAGER + ACTIVE.
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";

type Params = { id: string };

export const GET = withGuard<Params>(
  async (_req, { params }) => {
    const user = await db.user.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        sellerProfile: true,
        buyerProfile: { include: { industries: true, regions: true } },
      },
    });
    if (!user) {
      throw new ApiError(404, "NOT_FOUND", "Пользователь не найден.");
    }

    const [assetCount, buyerConversationCount, sellerConversationCount, auditLogs] = await Promise.all([
      db.asset.count({ where: { sellerId: user.id } }),
      db.conversation.count({ where: { buyerId: user.id } }),
      db.conversation.count({ where: { sellerId: user.id } }),
      db.auditLog.findMany({
        where: { targetType: "USER", targetId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { actor: { select: { id: true, name: true, email: true } } },
      }),
    ]);

    const { sellerProfile, buyerProfile, ...safeUser } = user;
    const profile = sellerProfile ?? buyerProfile ?? null;

    return ok({
      user: safeUser,
      profile,
      counts: {
        assets: assetCount,
        conversations: buyerConversationCount + sellerConversationCount,
      },
      auditLogs,
    });
  },
  { roles: ["PLATFORM_MANAGER"], requireActiveStatus: true }
);
