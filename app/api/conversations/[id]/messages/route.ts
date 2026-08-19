// GET/POST /api/conversations/:id/messages — architecture.md §5.6. Participants only.
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ok } from "@/lib/api/response";
import { parseJsonBody, parsePagination } from "@/lib/validation/common";
import { createMessageSchema } from "@/lib/validation/conversation";
import { loadConversationForParticipant } from "@/lib/conversations/helpers";

type Params = { id: string };

export const GET = withGuard<Params>(
  async (req: NextRequest, { params, session }) => {
    const userId = session!.user.id;
    await loadConversationForParticipant(params.id, userId);

    const searchParams = req.nextUrl.searchParams;
    const pagination = parsePagination(searchParams);

    const where = { conversationId: params.id };
    const [items, total] = await Promise.all([
      db.message.findMany({
        where,
        orderBy: { createdAt: "asc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      db.message.count({ where }),
    ]);

    return ok({ items, total, page: pagination.page, pageSize: pagination.pageSize });
  },
  { roles: ["SELLER", "BUYER"] }
);

export const POST = withGuard<Params>(
  async (req: NextRequest, { params, session }) => {
    const userId = session!.user.id;
    await loadConversationForParticipant(params.id, userId);
    const body = await parseJsonBody(req, createMessageSchema);

    const message = await db.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: { conversationId: params.id, senderId: userId, body: body.body },
      });
      await tx.conversation.update({
        where: { id: params.id },
        data: { lastMessageAt: created.createdAt },
      });
      return created;
    });

    return ok(message, 201);
  },
  { roles: ["SELLER", "BUYER"], requireActiveStatus: true }
);
