// POST /api/conversations/:id/read — architecture.md §5.6. Participants only.
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ok } from "@/lib/api/response";
import { loadConversationForParticipant } from "@/lib/conversations/helpers";

type Params = { id: string };

export const POST = withGuard<Params>(
  async (_req, { params, session }) => {
    const userId = session!.user.id;
    await loadConversationForParticipant(params.id, userId);

    const result = await db.message.updateMany({
      where: { conversationId: params.id, senderId: { not: userId }, readAt: null },
      data: { readAt: new Date() },
    });

    return ok({ updated: result.count });
  },
  { roles: ["SELLER", "BUYER"], requireActiveStatus: true }
);
