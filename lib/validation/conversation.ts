// architecture.md §5.6 — conversations & messages.
import { z } from "zod";

export const createConversationSchema = z
  .object({
    counterpartyId: z.string().trim().min(1),
    assetId: z.string().trim().min(1).optional().nullable(),
    message: z.string().trim().min(1).max(4000).optional(),
  })
  .strict();
export type CreateConversationInput = z.infer<typeof createConversationSchema>;

export const createMessageSchema = z
  .object({
    body: z.string().trim().min(1).max(4000),
  })
  .strict();
export type CreateMessageInput = z.infer<typeof createMessageSchema>;
