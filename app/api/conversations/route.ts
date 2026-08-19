// GET/POST /api/conversations — architecture.md §5.6.
import { NextRequest } from "next/server";
import { ConversationInitiator } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parseJsonBody, parsePagination } from "@/lib/validation/common";
import { createConversationSchema } from "@/lib/validation/conversation";
import { CONVERSATION_ASSET_SELECT, CONVERSATION_PARTY_SELECT } from "@/lib/conversations/helpers";

export const GET = withGuard(
  async (req: NextRequest, { session }) => {
    const userId = session!.user.id;
    const searchParams = req.nextUrl.searchParams;
    const pagination = parsePagination(searchParams);

    const where = { OR: [{ buyerId: userId }, { sellerId: userId }] };

    const [conversations, total] = await Promise.all([
      db.conversation.findMany({
        where,
        orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take,
        include: {
          buyer: { select: CONVERSATION_PARTY_SELECT },
          seller: { select: CONVERSATION_PARTY_SELECT },
          asset: { select: CONVERSATION_ASSET_SELECT },
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      }),
      db.conversation.count({ where }),
    ]);

    const conversationIds = conversations.map((c) => c.id);
    const unreadGroups = conversationIds.length
      ? await db.message.groupBy({
          by: ["conversationId"],
          where: { conversationId: { in: conversationIds }, senderId: { not: userId }, readAt: null },
          _count: { _all: true },
        })
      : [];
    const unreadByConversation = new Map(unreadGroups.map((g) => [g.conversationId, g._count._all]));

    const items = conversations.map((c) => ({
      id: c.id,
      assetId: c.assetId,
      buyerId: c.buyerId,
      sellerId: c.sellerId,
      status: c.status,
      initiatedBy: c.initiatedBy,
      lastMessageAt: c.lastMessageAt,
      createdAt: c.createdAt,
      asset: c.asset,
      counterparty: c.buyerId === userId ? c.seller : c.buyer,
      lastMessage: c.messages[0] ?? null,
      unreadCount: unreadByConversation.get(c.id) ?? 0,
    }));

    return ok({ items, total, page: pagination.page, pageSize: pagination.pageSize });
  },
  { roles: ["SELLER", "BUYER"] }
);

export const POST = withGuard(
  async (req: NextRequest, { session }) => {
    const body = await parseJsonBody(req, createConversationSchema);
    const me = session!.user;

    if (body.counterpartyId === me.id) {
      throw new ApiError(400, "VALIDATION_ERROR", "Нельзя создать тред с самим собой.");
    }

    const counterparty = await db.user.findUnique({ where: { id: body.counterpartyId } });
    if (!counterparty || counterparty.role === "PLATFORM_MANAGER") {
      throw new ApiError(404, "NOT_FOUND", "Пользователь не найден.");
    }
    if (counterparty.role === me.role) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Тред возможен только между покупателем и продавцом."
      );
    }
    if (counterparty.status === "REMOVED") {
      throw new ApiError(404, "NOT_FOUND", "Пользователь не найден.");
    }
    if (counterparty.status === "SUSPENDED") {
      throw new ApiError(403, "FORBIDDEN", "Этот пользователь временно заблокирован.");
    }

    const buyerId = me.role === "BUYER" ? me.id : counterparty.id;
    const sellerId = me.role === "SELLER" ? me.id : counterparty.id;
    const assetId = body.assetId ?? null;

    if (assetId) {
      const asset = await db.asset.findUnique({ where: { id: assetId } });
      if (!asset) {
        throw new ApiError(404, "NOT_FOUND", "Актив не найден.");
      }
      if (asset.sellerId !== sellerId) {
        throw new ApiError(400, "VALIDATION_ERROR", "Актив принадлежит другому продавцу.");
      }
    }

    // architecture.md §8 risk #1: SQLite's composite unique does not dedupe NULL
    // assetId rows, so we always look the thread up explicitly before creating.
    const existing = await db.conversation.findFirst({
      where: { buyerId, sellerId, assetId },
      include: {
        buyer: { select: CONVERSATION_PARTY_SELECT },
        seller: { select: CONVERSATION_PARTY_SELECT },
        asset: { select: CONVERSATION_ASSET_SELECT },
      },
    });
    if (existing) {
      return ok(existing, 200);
    }

    const initiatedBy: ConversationInitiator = me.role === "BUYER" ? "BUYER" : "SELLER";

    const created = await db.$transaction(async (tx) => {
      const conversation = await tx.conversation.create({
        data: { buyerId, sellerId, assetId, initiatedBy },
      });

      if (body.message) {
        await tx.message.create({
          data: { conversationId: conversation.id, senderId: me.id, body: body.message },
        });
        await tx.conversation.update({
          where: { id: conversation.id },
          data: { lastMessageAt: new Date() },
        });
      }

      return tx.conversation.findUniqueOrThrow({
        where: { id: conversation.id },
        include: {
          buyer: { select: CONVERSATION_PARTY_SELECT },
          seller: { select: CONVERSATION_PARTY_SELECT },
          asset: { select: CONVERSATION_ASSET_SELECT },
        },
      });
    });

    return ok(created, 201);
  },
  { roles: ["SELLER", "BUYER"], requireActiveStatus: true }
);
