"use client";

import { useEffect } from "react";
import { apiPost } from "@/components/lib/client-fetch";

/** Fires POST /api/conversations/:id/read once when a thread is opened
 * (architecture.md §5.6). Side effect lives in a tiny client island so the
 * surrounding page stays a plain Server Component. */
export function MarkAsRead({ conversationId }: { conversationId: string }) {
  useEffect(() => {
    apiPost(`/api/conversations/${conversationId}/read`).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  return null;
}
