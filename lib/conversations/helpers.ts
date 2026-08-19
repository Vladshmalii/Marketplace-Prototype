// Shared helpers for the conversations/messages endpoints (architecture.md §5.6).
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api/response";

export const CONVERSATION_PARTY_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
} as const;

export const CONVERSATION_ASSET_SELECT = {
  id: true,
  title: true,
  status: true,
  askingPrice: true,
  currency: true,
} as const;

/** Loads a conversation and enforces "only participants may access it" (§4.2/§4.4: private → 404). */
export async function loadConversationForParticipant(conversationId: string, userId: string) {
  const conversation = await db.conversation.findUnique({
    where: { id: conversationId },
    include: {
      buyer: { select: CONVERSATION_PARTY_SELECT },
      seller: { select: CONVERSATION_PARTY_SELECT },
      asset: { select: CONVERSATION_ASSET_SELECT },
    },
  });

  if (!conversation || (conversation.buyerId !== userId && conversation.sellerId !== userId)) {
    throw new ApiError(404, "NOT_FOUND", "Тред не найден.");
  }

  return conversation;
}

export function counterpartyOf<
  T extends { buyerId: string; sellerId: string; buyer: unknown; seller: unknown },
>(conversation: T, userId: string) {
  return conversation.buyerId === userId ? conversation.seller : conversation.buyer;
}
