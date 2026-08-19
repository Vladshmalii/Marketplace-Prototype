import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Pagination } from "@/components/Pagination";
import { SellerCard } from "@/components/SellerCard";
import { CheckboxGroupField, SearchField } from "@/components/filters/FilterFields";
import { FilterSidebar } from "@/components/filters/FilterSidebar";
import { INDUSTRIES, INDUSTRY_LABELS, REGIONS, REGION_LABELS } from "@/components/lib/enums";
import { buildQuery, serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { ListResponse, SellerProfile } from "@/components/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function toArray(v: string | string[] | undefined): string[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}
function toStr(v: string | string[] | undefined): string | undefined {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

export default async function BuyerSellersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRolePage("BUYER");
  const sp = await searchParams;

  const q = toStr(sp.q);
  const industry = toStr(sp.industry);
  const region = toStr(sp.region);
  const page = toStr(sp.page) ?? "1";

  const query = buildQuery({ q, industry, region, page });
  const res = await serverApiFetch<ListResponse<SellerProfile & { userId: string }>>(`/api/sellers${query}`);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <form method="get" className="lg:w-64">
        <FilterSidebar resetHref="/buyer/sellers" title="Фильтры продавцов">
          <SearchField name="q" defaultValue={q} placeholder="Компания, описание…" />
          <CheckboxGroupField
            legend="Отрасль"
            name="industry"
            selected={industry ? [industry] : []}
            options={INDUSTRIES.map((i) => ({ value: i, label: INDUSTRY_LABELS[i] }))}
          />
          <CheckboxGroupField
            legend="Регион"
            name="region"
            selected={region ? [region] : []}
            options={REGIONS.map((r) => ({ value: r, label: REGION_LABELS[r] }))}
          />
        </FilterSidebar>
      </form>

      <div className="flex-1 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary-700">Каталог продавцов</h1>
          <p className="text-sm text-ink-muted">{res.ok && res.data ? `Найдено: ${res.data.total}` : "Компании, представленные на платформе"}</p>
        </div>

        {!res.ok ? (
          <ErrorBanner message={res.error?.message ?? "Не удалось загрузить каталог продавцов."} />
        ) : res.data && res.data.items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {res.data.items.map((seller) => (
                <SellerCard key={seller.userId} seller={seller} userId={seller.userId} canConnect />
              ))}
            </div>
            <Pagination page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} searchParams={sp} />
          </>
        ) : (
          <EmptyState title="Продавцы не найдены" description="Измените фильтры, чтобы увидеть больше профилей." />
        )}
      </div>
    </div>
  );
}
