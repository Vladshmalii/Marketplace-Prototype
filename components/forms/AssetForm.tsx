"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiPatch, apiPost, ApiClientError } from "@/components/lib/client-fetch";
import { ASSET_TYPES, ASSET_TYPE_LABELS, DEAL_TYPES, DEAL_TYPE_LABELS, INDUSTRIES, INDUSTRY_LABELS, REGIONS, REGION_LABELS } from "@/components/lib/enums";
import type { Asset, AssetType, DealType, Industry, Region } from "@/components/lib/types";

export function AssetForm({ mode, asset }: { mode: "create" | "edit"; asset?: Asset }) {
  const router = useRouter();
  const [title, setTitle] = useState(asset?.title ?? "");
  const [summary, setSummary] = useState(asset?.summary ?? "");
  const [description, setDescription] = useState(asset?.description ?? "");
  const [type, setType] = useState<AssetType>(asset?.type ?? "OPERATING_BUSINESS");
  const [dealType, setDealType] = useState<DealType>(asset?.dealType ?? "FULL_ACQUISITION");
  const [industry, setIndustry] = useState<Industry>(asset?.industry ?? "SAAS");
  const [region, setRegion] = useState<Region>(asset?.region ?? "NORTH_AMERICA");
  const [location, setLocation] = useState(asset?.location ?? "");
  const [askingPrice, setAskingPrice] = useState(String(asset?.askingPrice ?? ""));
  const [revenue, setRevenue] = useState(asset?.revenue != null ? String(asset.revenue) : "");
  const [ebitda, setEbitda] = useState(asset?.ebitda != null ? String(asset.ebitda) : "");
  const [employeeCount, setEmployeeCount] = useState(asset?.employeeCount != null ? String(asset.employeeCount) : "");
  const [foundedYear, setFoundedYear] = useState(asset?.foundedYear != null ? String(asset.foundedYear) : "");
  const [publishNow, setPublishNow] = useState(asset ? asset.status === "ACTIVE" : false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload = {
      title,
      summary: summary || undefined,
      description,
      type,
      dealType,
      industry,
      region,
      location: location || undefined,
      askingPrice: Number(askingPrice),
      revenue: revenue === "" ? undefined : Number(revenue),
      ebitda: ebitda === "" ? undefined : Number(ebitda),
      employeeCount: employeeCount === "" ? undefined : Number(employeeCount),
      foundedYear: foundedYear === "" ? undefined : Number(foundedYear),
      ...(mode === "create" ? { status: publishNow ? "ACTIVE" : "DRAFT" } : {}),
    };

    try {
      if (mode === "create") {
        const created = await apiPost<Asset>("/api/assets", payload);
        router.push(`/seller/assets/${created.id}/edit`);
      } else if (asset) {
        await apiPatch<Asset>(`/api/assets/${asset.id}`, payload);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Не удалось сохранить актив.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="n5-label" htmlFor="title">
          Название
        </label>
        <input id="title" required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} className="n5-input" />
      </div>
      <div>
        <label className="n5-label" htmlFor="summary">
          Краткое описание (для карточки)
        </label>
        <input id="summary" maxLength={200} value={summary} onChange={(e) => setSummary(e.target.value)} className="n5-input" />
      </div>
      <div>
        <label className="n5-label" htmlFor="description">
          Полное описание
        </label>
        <textarea
          id="description"
          required
          rows={6}
          maxLength={10000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="n5-input"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="n5-label" htmlFor="type">
            Тип актива
          </label>
          <select id="type" value={type} onChange={(e) => setType(e.target.value as AssetType)} className="n5-select">
            {ASSET_TYPES.map((t) => (
              <option key={t} value={t}>
                {ASSET_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="n5-label" htmlFor="dealType">
            Структура сделки
          </label>
          <select id="dealType" value={dealType} onChange={(e) => setDealType(e.target.value as DealType)} className="n5-select">
            {DEAL_TYPES.map((d) => (
              <option key={d} value={d}>
                {DEAL_TYPE_LABELS[d]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="n5-label" htmlFor="industry">
            Отрасль
          </label>
          <select id="industry" value={industry} onChange={(e) => setIndustry(e.target.value as Industry)} className="n5-select">
            {INDUSTRIES.map((i) => (
              <option key={i} value={i}>
                {INDUSTRY_LABELS[i]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="n5-label" htmlFor="region">
            Регион
          </label>
          <select id="region" value={region} onChange={(e) => setRegion(e.target.value as Region)} className="n5-select">
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {REGION_LABELS[r]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="n5-label" htmlFor="location">
            Локация (детали)
          </label>
          <input id="location" value={location} onChange={(e) => setLocation(e.target.value)} className="n5-input" placeholder="Berlin, Germany" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <label className="n5-label" htmlFor="askingPrice">
            Цена, $
          </label>
          <input
            id="askingPrice"
            type="number"
            required
            min={0}
            value={askingPrice}
            onChange={(e) => setAskingPrice(e.target.value)}
            className="n5-input"
          />
        </div>
        <div>
          <label className="n5-label" htmlFor="revenue">
            Выручка, $
          </label>
          <input id="revenue" type="number" value={revenue} onChange={(e) => setRevenue(e.target.value)} className="n5-input" />
        </div>
        <div>
          <label className="n5-label" htmlFor="ebitda">
            EBITDA, $
          </label>
          <input id="ebitda" type="number" value={ebitda} onChange={(e) => setEbitda(e.target.value)} className="n5-input" />
        </div>
        <div>
          <label className="n5-label" htmlFor="employeeCount">
            Сотрудники
          </label>
          <input
            id="employeeCount"
            type="number"
            min={0}
            value={employeeCount}
            onChange={(e) => setEmployeeCount(e.target.value)}
            className="n5-input"
          />
        </div>
      </div>

      <div className="w-40">
        <label className="n5-label" htmlFor="foundedYear">
          Год основания
        </label>
        <input id="foundedYear" type="number" value={foundedYear} onChange={(e) => setFoundedYear(e.target.value)} className="n5-input" />
      </div>

      {mode === "create" ? (
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} className="n5-checkbox" />
          Опубликовать сразу (иначе будет сохранён как черновик)
        </label>
      ) : null}

      {error ? <p className="text-sm text-status-suspended">{error}</p> : null}
      <button type="submit" disabled={loading} className="n5-btn-primary">
        {loading ? "Сохраняем…" : mode === "create" ? "Создать актив" : "Сохранить изменения"}
      </button>
    </form>
  );
}
