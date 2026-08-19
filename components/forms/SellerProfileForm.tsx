"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiPatch, ApiClientError } from "@/components/lib/client-fetch";
import { INDUSTRIES, INDUSTRY_LABELS, REGIONS, REGION_LABELS } from "@/components/lib/enums";
import type { Industry, Region, SellerProfile } from "@/components/lib/types";

export function SellerProfileForm({ profile, disabled }: { profile: SellerProfile; disabled?: boolean }) {
  const router = useRouter();
  const [companyName, setCompanyName] = useState(profile.companyName);
  const [contactName, setContactName] = useState(profile.contactName);
  const [headline, setHeadline] = useState(profile.headline ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [website, setWebsite] = useState(profile.website ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [region, setRegion] = useState<Region | "">(profile.region ?? "");
  const [primaryIndustry, setPrimaryIndustry] = useState<Industry | "">(profile.primaryIndustry ?? "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      await apiPatch("/api/sellers/me", {
        companyName,
        contactName,
        headline: headline || null,
        bio: bio || null,
        website: website || null,
        phone: phone || null,
        region: region || null,
        primaryIndustry: primaryIndustry || null,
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
            <label className="n5-label" htmlFor="companyName">
              Название компании
            </label>
            <input id="companyName" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="n5-input" />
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
            О компании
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
            <label className="n5-label" htmlFor="region">
              Регион
            </label>
            <select id="region" value={region} onChange={(e) => setRegion(e.target.value as Region)} className="n5-select">
              <option value="">Не указан</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {REGION_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="n5-label" htmlFor="primaryIndustry">
              Основная отрасль
            </label>
            <select
              id="primaryIndustry"
              value={primaryIndustry}
              onChange={(e) => setPrimaryIndustry(e.target.value as Industry)}
              className="n5-select"
            >
              <option value="">Не указана</option>
              {INDUSTRIES.map((i) => (
                <option key={i} value={i}>
                  {INDUSTRY_LABELS[i]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? <p className="text-sm text-status-suspended">{error}</p> : null}
        {saved ? <p className="text-sm text-status-active">Профиль сохранён.</p> : null}
        <button type="submit" disabled={loading} className="n5-btn-primary">
          {loading ? "Сохраняем…" : "Сохранить профиль"}
        </button>
      </fieldset>
    </form>
  );
}
