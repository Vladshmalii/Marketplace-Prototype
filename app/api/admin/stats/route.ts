// GET /api/admin/stats — architecture.md §5.7. PLATFORM_MANAGER + ACTIVE.
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ok } from "@/lib/api/response";

export const GET = withGuard(
  async () => {
    const [usersByRole, usersByStatus, assetsByStatus, conversationCount, messageCount] = await Promise.all([
      db.user.groupBy({ by: ["role"], _count: { _all: true } }),
      db.user.groupBy({ by: ["status"], _count: { _all: true } }),
      db.asset.groupBy({ by: ["status"], _count: { _all: true } }),
      db.conversation.count(),
      db.message.count(),
    ]);

    return ok({
      usersByRole: Object.fromEntries(usersByRole.map((r) => [r.role, r._count._all])),
      usersByStatus: Object.fromEntries(usersByStatus.map((r) => [r.status, r._count._all])),
      assetsByStatus: Object.fromEntries(assetsByStatus.map((r) => [r.status, r._count._all])),
      conversations: conversationCount,
      messages: messageCount,
    });
  },
  { roles: ["PLATFORM_MANAGER"], requireActiveStatus: true }
);
