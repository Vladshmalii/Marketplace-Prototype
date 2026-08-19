"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiPatch, ApiClientError } from "@/components/lib/client-fetch";
import { BUYER_TYPES, BUYER_TYPE_LABELS, INDUSTRIES, INDUSTRY_LABELS, REGIONS, REGION_LABELS } from "@/components/lib/enums";
import { normalizeEnumArray, type BuyerProfile, type BuyerType, type Industry, type Region } from "@/components/lib/types";

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function BuyerProfileForm({ profile, disabled }: { profile: BuyerProfile; disabled?: boolean }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [contactName, setContactName] = useState(profile.contactName);
  const [headline, setHeadline] = useState(profile.headline ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [website, setWebsite] = useState(profile.website ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [buyerType, setBuyerType] = useState<BuyerType>(profile.buyerType);
  const [checkSizeMin, setCheckSizeMin] = useState(String(profile.checkSizeMin));
  const [checkSizeMax, setCheckSizeMax] = useState(String(profile.checkSizeMax));
  const [acquisitionTimeline, setAcquisitionTimeline] = useState(profile.acquisitionTimeline ?? "");
  const [isPublic, setIsPublic] = useState(profile.isPublic);
  const [industries, setIndustries] = useState<Industry[]>(normalizeEnumArray(profile.industries, "industry"));
  const [regions, setRegions] = useState<Region[]>(normalizeEnumArray(profile.regions, "region"));

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      await apiPatch("/api/buyers/me", {
        displayName,
        contactName,
        headline: headline || null,
        bio: bio || null,
        website: website || null,
        phone: phone || null,
        buyerType,
        checkSizeMin: Number(checkSizeMin),
        checkSizeMax: Number(checkSizeMax),
        currency: "USD",
        acquisitionTimeline: acquisitionTimeline || null,
        isPublic,
        industries,
        regions,
      });
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Не удалось сохранить профиль.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset disabled={disabled} className="space-y-4 disabled:opacity-60">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="n5-label" htmlFor="displayName">
              Имя / название фонда
            </label>
            <input id="displayName" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="n5-input" />
          </div>
          <div>
            <label className="n5-label" htmlFor="contactName">
              Контактное лицо
            </label>
            <input id="contactName" required value={contactName} onChange={(e) => setContactName(e.target.value)} className="n5-input" />
          </div>
        </div>
        <div>
          <label className="n5-label" htmlFor="headline">
            Заголовок / питч
          </label>
          <input id="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} className="n5-input" />
        </div>
        <div>
          <label className="n5-label" htmlFor="bio">
            О себе / фонде
          </label>
          <textarea id="bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} className="n5-input" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="n5-label" htmlFor="website">
              Сайт
            </label>
            <input id="website" value={website} onChange={(e) => setWebsite(e.target.value)} className="n5-input" />
          </div>
          <div>
            <label className="n5-label" htmlFor="phone">
              Телефон
            </label>
            <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="n5-input" />
          </div>
          <div>
            <label className="n5-label" htmlFor="buyerType">
              Тип покупателя
            </label>
            <select id="buyerType" value={buyerType} onChange={(e) => setBuyerType(e.target.value as BuyerType)} className="n5-select">
              {BUYER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {BUYER_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="n5-label" htmlFor="acquisitionTimeline">
              Горизонт сделки
            </label>
            <input
              id="acquisitionTimeline"
              value={acquisitionTimeline}
              onChange={(e) => setAcquisitionTimeline(e.target.value)}
              placeholder="3-6 месяцев"
              className="n5-input"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label className="n5-label" htmlFor="checkSizeMin">
              Чек от, $
            </label>
            <input
              id="checkSizeMin"
              type="number"
              min={0}
              required
              value={checkSizeMin}
              onChange={(e) => setCheckSizeMin(e.target.value)}
              className="n5-input"
            />
          </div>
          <div className="flex-1">
            <label className="n5-label" htmlFor="checkSizeMax">
              Чек до, $
            </label>
            <input
              id="checkSizeMax"
              type="number"
              min={0}
              required
              value={checkSizeMax}
              onChange={(e) => setCheckSizeMax(e.target.value)}
              className="n5-input"
            />
          </div>
        </div>

        <div>
          <label className="n5-label">Интересующие отрасли</label>
          <div className="flex flex-wrap gap-1.5">
            {INDUSTRIES.map((i) => (
              <button
                type="button"
                key={i}
                onClick={() => setIndustries((prev) => toggle(prev, i))}
                className={industries.includes(i) ? "n5-badge bg-primary-700 text-white" : "n5-chip"}
              >
                {INDUSTRY_LABELS[i]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="n5-label">Интересующие регионы</label>
          <div className="flex flex-wrap gap-1.5">
            {REGIONS.map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => setRegions((prev) => toggle(prev, r))}
                className={regions.includes(r) ? "n5-badge bg-primary-700 text-white" : "n5-chip"}
              >
                {REGION_LABELS[r]}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="n5-checkbox" />
          Показывать мой профиль в каталоге покупателей
        </label>

        {error ? <p className="text-sm text-status-suspended">{error}</p> : null}
        {saved ? <p className="text-sm text-status-active">Профиль сохранён.</p> : null}
        <button type="submit" disabled={loading} className="n5-btn-primary">
          {loading ? "Сохраняем…" : "Сохранить профиль"}
        </button>
      </fieldset>
    </form>
  );
}
