"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowCounterClockwise, Prohibit, Trash } from "@phosphor-icons/react/ssr";
import { ConfirmModal } from "@/components/ConfirmModal";
import { apiPatch } from "@/components/lib/client-fetch";
import type { AccountStatus } from "@/components/lib/types";

/** Suspend / reinstate / remove — the single status endpoint from architecture.md
 * §5.7 (PATCH /api/admin/users/:id/status). Self and other PLATFORM_MANAGER
 * accounts are protected server-side (403); we also hide the controls client-side. */
export function UserStatusActions({
  userId,
  status,
  isSelfOrManager,
}: {
  userId: string;
  status: AccountStatus;
  isSelfOrManager: boolean;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");

  async function setStatus(next: AccountStatus) {
    await apiPatch(`/api/admin/users/${userId}/status`, { status: next, note: note || undefined });
    router.refresh();
  }

  // Every branch shares the same fixed height (h-8) so table rows line up
  // regardless of which branch renders. Buttons are icon-only at a fixed
  // 32x32px (see .n5-icon-btn-*): a text label like "Приостановить" vs.
  // "Восстановить" is a different pixel width in every language, which used to
  // make some rows wrap their buttons onto a second line and others not — a
  // fixed-size icon button can never do that, so row height stays constant.
  if (isSelfOrManager) {
    return (
      <div className="flex h-8 items-center">
        <span className="text-xs text-ink-faint">Недоступно</span>
      </div>
    );
  }

  if (status === "REMOVED") {
    return (
      <div className="flex h-8 items-center">
        <span className="text-xs text-ink-faint">Удалён окончательно</span>
      </div>
    );
  }

  return (
    <div className="flex h-8 items-center gap-2">
      {status === "ACTIVE" ? (
        <ConfirmModal
          trigger={(open) => (
            <button type="button" onClick={open} className="n5-icon-btn-secondary" title="Приостановить" aria-label="Приостановить">
              <Prohibit size={16} weight="regular" aria-hidden="true" />
            </button>
          )}
          title="Приостановить аккаунт?"
          description="Пользователь сохранит доступ на чтение, но не сможет выполнять действия до восстановления."
          confirmLabel="Приостановить"
          onConfirm={() => setStatus("SUSPENDED")}
        >
          <NoteInput note={note} setNote={setNote} />
        </ConfirmModal>
      ) : (
        <ConfirmModal
          trigger={(open) => (
            <button type="button" onClick={open} className="n5-icon-btn-secondary" title="Восстановить" aria-label="Восстановить">
              <ArrowCounterClockwise size={16} weight="regular" aria-hidden="true" />
            </button>
          )}
          title="Восстановить аккаунт?"
          confirmLabel="Восстановить"
          onConfirm={() => setStatus("ACTIVE")}
        >
          <NoteInput note={note} setNote={setNote} />
        </ConfirmModal>
      )}
      <ConfirmModal
        trigger={(open) => (
          <button type="button" onClick={open} className="n5-icon-btn-danger" title="Удалить" aria-label="Удалить">
            <Trash size={16} weight="regular" aria-hidden="true" />
          </button>
        )}
        title="Удалить пользователя?"
        description="Действие необратимо: восстановить удалённый аккаунт нельзя."
        confirmLabel="Удалить"
        danger
        onConfirm={() => setStatus("REMOVED")}
      >
        <NoteInput note={note} setNote={setNote} />
      </ConfirmModal>
    </div>
  );
}

function NoteInput({ note, setNote }: { note: string; setNote: (v: string) => void }) {
  return (
    <div>
      <label className="n5-label" htmlFor="admin-note">
        Комментарий (необязательно)
      </label>
      <input id="admin-note" value={note} onChange={(e) => setNote(e.target.value)} className="n5-input" />
    </div>
  );
}
