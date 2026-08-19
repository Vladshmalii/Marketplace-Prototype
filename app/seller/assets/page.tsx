import Link from "next/link";
import { Buildings, Plus } from "@phosphor-icons/react/ssr";
import { AssetCard } from "@/components/AssetCard";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { AssetStatusActions } from "@/components/seller/AssetStatusActions";
import { ASSET_STATUSES, ASSET_STATUS_LABELS } from "@/components/lib/enums";
import { buildQuery, serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { Asset, ListResponse } from "@/components/lib/types";

export const dynamic = "force-dynamic";

export default async function SellerAssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const me = await requireRolePage("SELLER");
  const { status } = await searchParams;

  const res = await serverApiFetch<ListResponse<Asset>>(`/api/assets/mine${buildQuery({ status, pageSize: 50 })}`);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-primary-700">Мои активы</h1>
          <p className="text-sm text-ink-muted">Публикация, редактирование и статусы ваших активов.</p>
        </div>
        <Link href="/seller/assets/new" className="n5-btn-accent">
          <Plus size={16} weight="bold" aria-hidden="true" />
          Новый актив
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <a href="/seller/assets" className={`n5-chip ${!status ? "bg-primary-700 text-white" : ""}`}>
          Все
        </a>
        {ASSET_STATUSES.map((s) => (
          <a key={s} href={`/seller/assets?status=${s}`} className={`n5-chip ${status === s ? "bg-primary-700 text-white" : ""}`}>
            {ASSET_STATUS_LABELS[s]}
          </a>
        ))}
      </div>

      {!res.ok ? (
        <ErrorBanner message={res.error?.message ?? "Не удалось загрузить активы."} />
      ) : res.data && res.data.items.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {res.data.items.map((asset) => (
            <div key={asset.id} className="space-y-2">
              <AssetCard asset={asset} showStatus />
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/seller/assets/${asset.id}/edit`}
                  className="n5-focus shrink-0 text-sm font-medium text-primary-700 hover:underline"
                >
                  Редактировать
                </Link>
                {me.user.status === "ACTIVE" ? (
                  <div className="flex min-w-0 flex-1 justify-end">
                    <AssetStatusActions asset={asset} />
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="У вас пока нет активов"
          description="Опубликуйте первый актив, чтобы его увидели покупатели."
          icon={Buildings}
          action={
            <Link href="/seller/assets/new" className="n5-btn-accent">
              <Plus size={16} weight="bold" aria-hidden="true" />
              Создать актив
            </Link>
          }
        />
      )}
    </div>
  );
}
