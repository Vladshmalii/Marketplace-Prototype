"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowsClockwise } from "@phosphor-icons/react/ssr";
import { ConfirmModal } from "@/components/ConfirmModal";
import { ASSET_STATUSES, ASSET_STATUS_LABELS } from "@/components/lib/enums";
import { apiPatch } from "@/components/lib/client-fetch";
import type { AssetStatus } from "@/components/lib/types";

/** Platform Manager status override for any asset (architecture.md §5.7 PATCH
 * /api/admin/assets/:id/status) — unlike the seller flow, PM can pick any target status. */
export function AssetAdminStatusActions({ assetId, status }: { assetId: string; status: AssetStatus }) {
  const router = useRouter();
  const [next, setNext] = useState<AssetStatus>(status);
  const [note, setNote] = useState("");

  return (
    <ConfirmModal
      trigger={(open) => (
        <button type="button" onClick={open} className="n5-btn-secondary px-2.5 py-1 text-xs">
          <ArrowsClockwise size={14} weight="regular" aria-hidden="true" />
          Изменить статус
        </button>
      )}
      title="Изменить статус актива"
      confirmLabel="Сохранить"
      onConfirm={async () => {
        await apiPatch(`/api/admin/assets/${assetId}/status`, { status: next, note: note || undefined });
        router.refresh();
      }}
    >
      <div className="space-y-3">
        <div>
          <label className="n5-label" htmlFor="next-status">
            Новый статус
          </label>
          <select id="next-status" value={next} onChange={(e) => setNext(e.target.value as AssetStatus)} className="n5-select">
            {ASSET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {ASSET_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="n5-label" htmlFor="admin-asset-note">
            Комментарий (необязательно)
          </label>
          <input id="admin-asset-note" value={note} onChange={(e) => setNote(e.target.value)} className="n5-input" />
        </div>
      </div>
    </ConfirmModal>
  );
}
