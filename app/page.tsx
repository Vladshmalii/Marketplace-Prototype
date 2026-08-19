import { AssetCard } from "@/components/AssetCard";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Pagination } from "@/components/Pagination";
import { CheckboxGroupField, RangeField, SearchField, SelectField } from "@/components/filters/FilterFields";
import { FilterSidebar } from "@/components/filters/FilterSidebar";
import { ASSET_TYPES, ASSET_TYPE_LABELS, DEAL_TYPES, DEAL_TYPE_LABELS, INDUSTRIES, INDUSTRY_LABELS, REGIONS, REGION_LABELS } from "@/components/lib/enums";
import { buildQuery, serverApiFetch } from "@/components/lib/server-fetch";
import type { Asset, ListResponse } from "@/components/lib/types";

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

export default async function HomePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;

  const industry = toArray(sp.industry);
  const region = toArray(sp.region);
  const q = toStr(sp.q);
  const type = toStr(sp.type);
  const dealType = toStr(sp.dealType);
  const priceMin = toStr(sp.priceMin);
  const priceMax = toStr(sp.priceMax);
  const revenueMin = toStr(sp.revenueMin);
  const sort = toStr(sp.sort) ?? "newest";
  const page = toStr(sp.page) ?? "1";

  const query = buildQuery({
    q,
    industry,
    region,
    type,
    dealType,
    priceMin,
    priceMax,
    revenueMin,
    sort,
    page,
  });

  const res = await serverApiFetch<ListResponse<Asset>>(`/api/assets${query}`);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <form method="get" className="lg:w-64">
        <FilterSidebar resetHref="/">
          <SearchField name="q" defaultValue={q} placeholder="Название, описание…" />
          <CheckboxGroupField
            legend="Отрасль"
            name="industry"
            selected={industry}
            options={INDUSTRIES.map((i) => ({ value: i, label: INDUSTRY_LABELS[i] }))}
          />
          <CheckboxGroupField
            legend="Регион"
            name="region"
            selected={region}
            options={REGIONS.map((r) => ({ value: r, label: REGION_LABELS[r] }))}
          />
          <SelectField
            label="Тип актива"
            name="type"
            defaultValue={type}
            options={ASSET_TYPES.map((t) => ({ value: t, label: ASSET_TYPE_LABELS[t] }))}
          />
          <SelectField
            label="Структура сделки"
            name="dealType"
            defaultValue={dealType}
            options={DEAL_TYPES.map((d) => ({ value: d, label: DEAL_TYPE_LABELS[d] }))}
          />
          <RangeField legend="Цена, $" minName="priceMin" maxName="priceMax" minDefault={priceMin} maxDefault={priceMax} />
          <div>
            <label className="n5-label" htmlFor="revenueMin">
              Выручка от, $
            </label>
            <input id="revenueMin" name="revenueMin" type="number" min={0} defaultValue={revenueMin} className="n5-input" />
          </div>
        </FilterSidebar>
      </form>

      <div className="flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-primary-700">Публичный листинг активов</h1>
            <p className="mt-1 text-sm text-ink-muted">
              {res.ok && res.data ? `Найдено активов: ${res.data.total}` : "M&A-сделки, доступные на платформе"}
            </p>
          </div>
          <form method="get" className="flex items-center gap-2">
            {Object.entries(sp)
              .filter(([k]) => k !== "sort" && k !== "page")
              .flatMap(([k, v]) => toArray(v).map((val) => ({ k, val })))
              .map(({ k, val }, idx) => (
                <input key={`${k}-${idx}`} type="hidden" name={k} value={val} />
              ))}
            <label className="text-sm text-ink-muted" htmlFor="sort">
              Сортировка:
            </label>
            <select id="sort" name="sort" defaultValue={sort} className="n5-select w-auto">
              <option value="newest">Сначала новые</option>
              <option value="price_asc">Цена: по возрастанию</option>
              <option value="price_desc">Цена: по убыванию</option>
              <option value="revenue_desc">Выручка: по убыванию</option>
            </select>
            <button type="submit" className="n5-btn-secondary">
              Ок
            </button>
          </form>
        </div>

        {!res.ok ? (
          <ErrorBanner message={res.error?.message ?? "Не удалось загрузить листинг активов."} />
        ) : res.data && res.data.items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {res.data.items.map((asset) => (
                <AssetCard key={asset.id} asset={asset} />
              ))}
            </div>
            <Pagination page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} searchParams={sp} />
          </>
        ) : (
          <EmptyState
            title="Активы не найдены"
            description="Попробуйте изменить параметры фильтров или поисковый запрос."
          />
        )}
      </div>
    </div>
  );
}
