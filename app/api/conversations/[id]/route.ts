// GET /api/conversations/:id — architecture.md §5.6. Participants only.
import { ok } from "@/lib/api/response";
import { withGuard } from "@/lib/auth/guard";
import { counterpartyOf, loadConversationForParticipant } from "@/lib/conversations/helpers";

type Params = { id: string };

export const GET = withGuard<Params>(
  async (_req, { params, session }) => {
    const userId = session!.user.id;
    const conversation = await loadConversationForParticipant(params.id, userId);

    return ok({
      id: conversation.id,
      assetId: conversation.assetId,
      buyerId: conversation.buyerId,
      sellerId: conversation.sellerId,
      status: conversation.status,
      initiatedBy: conversation.initiatedBy,
      lastMessageAt: conversation.lastMessageAt,
      createdAt: conversation.createdAt,
      asset: conversation.asset,
      counterparty: counterpartyOf(conversation, userId),
    });
  },
  { roles: ["SELLER", "BUYER"] }
);
