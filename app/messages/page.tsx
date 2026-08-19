import Link from "next/link";
import { ChatCircleText, Tray } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatusBadge } from "@/components/StatusBadge";
import { MarkAsRead } from "@/components/messages/MarkAsRead";
import { MessageComposer } from "@/components/messages/MessageComposer";
import { formatDateTime } from "@/components/lib/format";
import { serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { ConversationSummary, ListResponse, Message } from "@/components/lib/types";

export const dynamic = "force-dynamic";

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const me = await requireRolePage(["SELLER", "BUYER"]);
  const { c } = await searchParams;

  const inboxRes = await serverApiFetch<ListResponse<ConversationSummary> | ConversationSummary[]>("/api/conversations");
  const conversations: ConversationSummary[] = Array.isArray(inboxRes.data)
    ? inboxRes.data
    : inboxRes.data?.items ?? [];

  let activeConversation: ConversationSummary | undefined = conversations.find((conv) => conv.id === c);
  let messages: Message[] = [];
  let threadError: string | null = null;

  if (c) {
    const [convRes, msgsRes] = await Promise.all([
      serverApiFetch<ConversationSummary>(`/api/conversations/${c}`),
      serverApiFetch<ListResponse<Message> | Message[]>(`/api/conversations/${c}/messages?pageSize=50`),
    ]);
    if (convRes.ok && convRes.data) activeConversation = convRes.data;
    if (msgsRes.ok && msgsRes.data) {
      messages = Array.isArray(msgsRes.data) ? msgsRes.data : msgsRes.data.items;
    } else if (!msgsRes.ok) {
      threadError = msgsRes.error?.message ?? "Не удалось загрузить сообщения.";
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="n5-card divide-y divide-surface-border lg:col-span-1">
        <div className="p-4">
          <h1 className="text-lg font-semibold text-primary-700">Сообщения</h1>
        </div>
        {!inboxRes.ok ? (
          <div className="p-4">
            <ErrorBanner message={inboxRes.error?.message ?? "Не удалось загрузить переписки."} />
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Переписок пока нет"
              description="Начните диалог с карточки актива, продавца или покупателя."
              icon={Tray}
            />
          </div>
        ) : (
          conversations.map((conv) => (
            <Link
              key={conv.id}
              href={`/messages?c=${conv.id}`}
              className={`block p-4 transition-colors duration-200 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-300 ${
                conv.id === c ? "bg-surface-muted" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate font-medium text-ink">{conv.counterparty?.name ?? "Собеседник"}</span>
                {conv.unreadCount ? (
                  <span className="n5-badge shrink-0 bg-accent-100 text-accent-700">{conv.unreadCount}</span>
                ) : null}
              </div>
              {conv.asset?.title ? <p className="truncate text-xs text-ink-faint">{conv.asset.title}</p> : null}
              <p className="mt-1 line-clamp-1 text-sm text-ink-muted">{conv.lastMessage?.body ?? "Нет сообщений"}</p>
              <p className="mt-0.5 text-xs text-ink-faint">{formatDateTime(conv.lastMessageAt)}</p>
            </Link>
          ))
        )}
      </div>

      <div className="n5-card flex flex-col p-4 lg:col-span-2">
        {!c ? (
          <EmptyState
            title="Выберите переписку"
            description="Выберите тред слева, чтобы посмотреть сообщения."
            icon={ChatCircleText}
          />
        ) : threadError ? (
          <ErrorBanner message={threadError} />
        ) : (
          <>
            <MarkAsRead conversationId={c} />
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-surface-border pb-3">
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-ink">{activeConversation?.counterparty?.name ?? "Собеседник"}</h2>
                {activeConversation?.asset?.title ? (
                  <p className="truncate text-xs text-ink-faint">{activeConversation.asset.title}</p>
                ) : null}
              </div>
              {activeConversation ? (
                <div className="shrink-0">
                  <StatusBadge kind="conversation" status={activeConversation.status} />
                </div>
              ) : null}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto py-2" style={{ maxHeight: "50vh" }}>
              {messages.length === 0 ? (
                <p className="text-sm text-ink-muted">Сообщений пока нет. Начните диалог.</p>
              ) : (
                messages.map((m) => {
                  const isMine = m.senderId === me.user.id;
                  return (
                    <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                          isMine ? "bg-primary-700 text-white" : "bg-surface-muted text-ink"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.body}</p>
                        <p className={`mt-1 text-[10px] ${isMine ? "text-primary-100" : "text-ink-faint"}`}>{formatDateTime(m.createdAt)}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <MessageComposer conversationId={c} disabled={me.user.status !== "ACTIVE"} />
          </>
        )}
      </div>
    </div>
  );
}
