import Link from "next/link";
import { AssetAdminStatusActions } from "@/components/admin/AssetAdminStatusActions";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Pagination } from "@/components/Pagination";
import { StatusBadge } from "@/components/StatusBadge";
import { SearchField, SelectField } from "@/components/filters/FilterFields";
import { FilterSidebar } from "@/components/filters/FilterSidebar";
import { ASSET_STATUSES, ASSET_STATUS_LABELS } from "@/components/lib/enums";
import { formatMoney } from "@/components/lib/format";
import { buildQuery, serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { Asset, ListResponse } from "@/components/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
function toStr(v: string | string[] | undefined): string | undefined {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

export default async function AdminAssetsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRolePage("PLATFORM_MANAGER");
  const sp = await searchParams;

  const q = toStr(sp.q);
  const status = toStr(sp.status);
  const page = toStr(sp.page) ?? "1";

  const query = buildQuery({ q, status, page, pageSize: 20 });
  const res = await serverApiFetch<ListResponse<Asset>>(`/api/admin/assets${query}`);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <form method="get" className="lg:w-64">
        <FilterSidebar resetHref="/admin/assets" title="Фильтры">
          <SearchField name="q" defaultValue={q} placeholder="Название…" />
          <SelectField
            label="Статус"
            name="status"
            defaultValue={status}
            options={ASSET_STATUSES.map((s) => ({ value: s, label: ASSET_STATUS_LABELS[s] }))}
          />
        </FilterSidebar>
      </form>

      <div className="flex-1 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary-700">Активы</h1>
          <p className="text-sm text-ink-muted">{res.ok && res.data ? `Всего: ${res.data.total}` : "Все активы во всех статусах"}</p>
        </div>

        {!res.ok ? (
          <ErrorBanner message={res.error?.message ?? "Не удалось загрузить активы."} />
        ) : res.data && res.data.items.length > 0 ? (
          <>
            <div className="n5-card overflow-x-auto">
              {/* table-fixed + explicit widths: keeps every row's columns aligned
                  regardless of title/seller-name length or which action buttons a
                  given status shows (see same fix on /admin/users). */}
              <table className="w-full min-w-[820px] table-fixed text-sm">
                <thead className="border-b border-surface-border bg-surface-muted text-left text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="w-[26%] px-4 py-1.5">Название</th>
                    <th className="w-[18%] px-4 py-1.5">Продавец</th>
                    <th className="w-[18%] px-4 py-1.5">Цена</th>
                    <th className="w-[14%] px-4 py-1.5">Статус</th>
                    <th className="w-[24%] px-4 py-1.5">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {res.data.items.map((a) => (
                    <tr key={a.id} className="border-b border-surface-border last:border-0">
                      <td className="px-4 py-1.5">
                        <Link
                          href={`/assets/${a.id}`}
                          className="n5-focus block truncate font-medium text-ink hover:text-primary-700 hover:underline"
                          title={a.title}
                        >
                          {a.title}
                        </Link>
                      </td>
                      <td className="truncate px-4 py-1.5 text-ink-muted" title={a.seller?.companyName ?? a.sellerId}>
                        {a.seller?.companyName ?? a.sellerId}
                      </td>
                      {/* Money is never truncated — an ellipsized price is worse than a
                          slightly wider column in a marketplace built on trust in numbers. */}
                      <td className="whitespace-nowrap px-4 py-1.5 font-tabular">{formatMoney(a.askingPrice, a.currency)}</td>
                      <td className="px-4 py-1.5">
                        <StatusBadge kind="asset" status={a.status} />
                      </td>
                      <td className="px-4 py-1.5">
                        <AssetAdminStatusActions assetId={a.id} status={a.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} searchParams={sp} />
          </>
        ) : (
          <EmptyState title="Активы не найдены" />
        )}
      </div>
    </div>
  );
}
