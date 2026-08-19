"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";
import { ASSET_STATUS_LABELS, nextAssetStatuses } from "@/components/lib/enums";
import { apiDelete, apiPatch } from "@/components/lib/client-fetch";
import type { Asset, AssetStatus } from "@/components/lib/types";

/** Quick status transitions for a seller's own asset (architecture.md §2.4, PATCH/DELETE /api/assets/:id). */
export function AssetStatusActions({ asset }: { asset: Asset }) {
  const router = useRouter();
  const [target, setTarget] = useState<AssetStatus | null>(null);

  const options = nextAssetStatuses(asset.status);

  async function applyStatus(status: AssetStatus) {
    await apiPatch(`/api/assets/${asset.id}`, { status });
    router.refresh();
  }

  async function archiveNow() {
    await apiDelete(`/api/assets/${asset.id}`);
    router.refresh();
  }

  if (options.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {options.map((status) =>
        status === "ARCHIVED" ? (
          <ConfirmModal
            key={status}
            trigger={(open) => (
              <button type="button" onClick={open} className="n5-btn-secondary text-xs">
                Архивировать
              </button>
            )}
            title="Архивировать актив?"
            description="Актив исчезнет из публичного листинга. Его можно будет восстановить позже."
            confirmLabel="Архивировать"
            danger
            onConfirm={archiveNow}
          />
        ) : (
          <ConfirmModal
            key={status}
            trigger={(open) => (
              <button
                type="button"
                onClick={() => {
                  setTarget(status);
                  open();
                }}
                className="n5-btn-secondary text-xs"
              >
                {ASSET_STATUS_LABELS[status]}
              </button>
            )}
            title={`Изменить статус на «${ASSET_STATUS_LABELS[status]}»?`}
            confirmLabel="Изменить"
            onConfirm={() => applyStatus(target ?? status)}
          />
        )
      )}
    </div>
  );
}
