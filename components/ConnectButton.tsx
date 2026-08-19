"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChatCircleText } from "@phosphor-icons/react/ssr";
import { apiPost, ApiClientError } from "@/components/lib/client-fetch";

interface ConversationRef {
  id: string;
}

/** Initiates (or reopens, idempotently) a conversation with a counterparty and
 * navigates to the messages page (architecture.md §5.6 POST /api/conversations). */
export function ConnectButton({
  counterpartyId,
  assetId,
  label = "Связаться",
  className = "n5-btn-accent",
}: {
  counterpartyId: string;
  assetId?: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const conv = await apiPost<ConversationRef>("/api/conversations", {
        counterpartyId,
        ...(assetId ? { assetId } : {}),
      });
      router.push(`/messages?c=${conv.id}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Не удалось начать переписку.");
      }
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button type="button" onClick={handleClick} disabled={loading} className={className}>
        <ChatCircleText size={16} weight="regular" aria-hidden="true" />
        {loading ? "Открываем чат…" : label}
      </button>
      {error ? <span className="text-xs text-status-suspended">{error}</span> : null}
    </div>
  );
}
