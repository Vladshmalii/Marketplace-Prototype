"use client";

import { useState, type ReactNode } from "react";

/** Generic confirmation dialog (no native confirm()) used for destructive/admin
 * actions: suspend/reinstate/remove a user, change an asset's status, archive an asset. */
export function ConfirmModal({
  trigger,
  title,
  description,
  confirmLabel = "Подтвердить",
  cancelLabel = "Отмена",
  danger = false,
  onConfirm,
  children,
}: {
  trigger: (open: () => void) => ReactNode;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setLoading(true);
    setError(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось выполнить действие.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {trigger(() => setOpen(true))}
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !loading && setOpen(false)}
        >
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-panel" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-ink">{title}</h3>
            {description ? <p className="mt-1.5 text-sm text-ink-muted">{description}</p> : null}
            {children ? <div className="mt-3">{children}</div> : null}
            {error ? <p className="mt-2 text-sm text-status-suspended">{error}</p> : null}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="n5-btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                {cancelLabel}
              </button>
              <button
                type="button"
                className={danger ? "n5-btn-danger" : "n5-btn-primary"}
                onClick={handleConfirm}
                disabled={loading}
              >
                {loading ? "Выполняется…" : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
