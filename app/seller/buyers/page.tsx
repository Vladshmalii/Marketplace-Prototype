import { BuyerCard } from "@/components/BuyerCard";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Pagination } from "@/components/Pagination";
import { CheckboxGroupField, RangeField, SearchField, SelectField } from "@/components/filters/FilterFields";
import { FilterSidebar } from "@/components/filters/FilterSidebar";
import { BUYER_TYPES, BUYER_TYPE_LABELS, INDUSTRIES, INDUSTRY_LABELS, REGIONS, REGION_LABELS } from "@/components/lib/enums";
import { buildQuery, serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { BuyerProfile, ListResponse } from "@/components/lib/types";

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

export default async function SellerBuyersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRolePage("SELLER");
  const sp = await searchParams;

  const q = toStr(sp.q);
  const industry = toArray(sp.industry);
  const region = toArray(sp.region);
  const buyerType = toStr(sp.buyerType);
  const checkSizeMin = toStr(sp.checkSizeMin);
  const checkSizeMax = toStr(sp.checkSizeMax);
  const page = toStr(sp.page) ?? "1";

  const query = buildQuery({ q, industry, region, buyerType, checkSizeMin, checkSizeMax, page });
  const res = await serverApiFetch<ListResponse<BuyerProfile & { userId: string }>>(`/api/buyers${query}`);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <form method="get" className="lg:w-64">
        <FilterSidebar resetHref="/seller/buyers" title="Фильтры покупателей">
          <SearchField name="q" defaultValue={q} placeholder="Имя, описание…" />
          <CheckboxGroupField
            legend="Отрасли интереса"
            name="industry"
            selected={industry}
            options={INDUSTRIES.map((i) => ({ value: i, label: INDUSTRY_LABELS[i] }))}
          />
          <CheckboxGroupField
            legend="Регионы интереса"
            name="region"
            selected={region}
            options={REGIONS.map((r) => ({ value: r, label: REGION_LABELS[r] }))}
          />
          <SelectField
            label="Тип покупателя"
            name="buyerType"
            defaultValue={buyerType}
            options={BUYER_TYPES.map((t) => ({ value: t, label: BUYER_TYPE_LABELS[t] }))}
          />
          <RangeField legend="Чек, $" minName="checkSizeMin" maxName="checkSizeMax" minDefault={checkSizeMin} maxDefault={checkSizeMax} />
        </FilterSidebar>
      </form>

      <div className="flex-1 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary-700">Каталог покупателей</h1>
          <p className="text-sm text-ink-muted">{res.ok && res.data ? `Найдено: ${res.data.total}` : "Публичные профили покупателей"}</p>
        </div>

        {!res.ok ? (
          <ErrorBanner message={res.error?.message ?? "Не удалось загрузить каталог покупателей."} />
        ) : res.data && res.data.items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {res.data.items.map((buyer) => (
                <BuyerCard key={buyer.userId} buyer={buyer} userId={buyer.userId} canConnect />
              ))}
            </div>
            <Pagination page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} searchParams={sp} />
          </>
        ) : (
          <EmptyState title="Покупатели не найдены" description="Измените фильтры, чтобы увидеть больше профилей." />
        )}
      </div>
    </div>
  );
}
