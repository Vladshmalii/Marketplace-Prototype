"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PaperPlaneTilt } from "@phosphor-icons/react/ssr";
import { apiPost, ApiClientError } from "@/components/lib/client-fetch";

export function MessageComposer({ conversationId, disabled }: { conversationId: string; disabled?: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await apiPost(`/api/conversations/${conversationId}/messages`, { body });
      setBody("");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Не удалось отправить сообщение.");
    } finally {
      setLoading(false);
    }
  }

  if (disabled) {
    return <p className="border-t border-surface-border pt-3 text-sm text-ink-muted">Отправка сообщений недоступна для приостановленного аккаунта.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-surface-border pt-3">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={2}
        maxLength={4000}
        placeholder="Напишите сообщение…"
        className="n5-input flex-1 resize-none"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            (e.currentTarget.form as HTMLFormElement | null)?.requestSubmit();
          }
        }}
      />
      <button type="submit" disabled={loading || !body.trim()} className="n5-btn-accent">
        <PaperPlaneTilt size={16} weight="fill" aria-hidden="true" />
        {loading ? "…" : "Отправить"}
      </button>
      {error ? <span className="text-xs text-status-suspended">{error}</span> : null}
    </form>
  );
}
