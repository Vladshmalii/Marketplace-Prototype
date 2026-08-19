"use client";

import { useState, type FormEvent } from "react";
import { apiPost, ApiClientError } from "@/components/lib/client-fetch";
import { BUYER_TYPES, BUYER_TYPE_LABELS, INDUSTRIES, INDUSTRY_LABELS, REGIONS, REGION_LABELS } from "@/components/lib/enums";
import type { BuyerType, Industry, Region, Role, SafeUser } from "@/components/lib/types";

function roleHome(role: string): string {
  if (role === "SELLER") return "/seller/assets";
  if (role === "BUYER") return "/buyer/profile";
  return "/";
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function RegisterForm() {
  const [role, setRole] = useState<Role>("SELLER");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Seller profile fields
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [sellerRegion, setSellerRegion] = useState<Region | "">("");
  const [primaryIndustry, setPrimaryIndustry] = useState<Industry | "">("");

  // Buyer profile fields
  const [displayName, setDisplayName] = useState("");
  const [buyerContactName, setBuyerContactName] = useState("");
  const [buyerType, setBuyerType] = useState<BuyerType>("INDIVIDUAL");
  const [checkSizeMin, setCheckSizeMin] = useState("100000");
  const [checkSizeMax, setCheckSizeMax] = useState("5000000");
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const profile =
      role === "SELLER"
        ? {
            companyName,
            contactName: contactName || name,
            region: sellerRegion || undefined,
            primaryIndustry: primaryIndustry || undefined,
          }
        : {
            displayName,
            contactName: buyerContactName || name,
            buyerType,
            checkSizeMin: Number(checkSizeMin),
            checkSizeMax: Number(checkSizeMax),
            currency: "USD",
            industries,
            regions,
          };

    try {
      const res = await apiPost<{ user: SafeUser }>("/api/auth/register", {
        email,
        password,
        name,
        role,
        profile,
      });
      window.location.href = roleHome(res.user.role);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Не удалось зарегистрироваться.");
      }
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="n5-label">Роль</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRole("SELLER")}
            className={role === "SELLER" ? "n5-btn-primary flex-1" : "n5-btn-secondary flex-1"}
          >
            Продавец
          </button>
          <button
            type="button"
            onClick={() => setRole("BUYER")}
            className={role === "BUYER" ? "n5-btn-primary flex-1" : "n5-btn-secondary flex-1"}
          >
            Покупатель
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="n5-label" htmlFor="name">
            Ваше имя
          </label>
          <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="n5-input" />
        </div>
        <div>
          <label className="n5-label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="n5-input"
            autoComplete="email"
          />
        </div>
      </div>
      <div>
        <label className="n5-label" htmlFor="password">
          Пароль
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="n5-input"
          autoComplete="new-password"
        />
      </div>

      <div className="space-y-4 border-t border-surface-border pt-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
          {role === "SELLER" ? "Профиль продавца" : "Профиль покупателя"}
        </h2>

        {role === "SELLER" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="n5-label" htmlFor="companyName">
                Название компании
              </label>
              <input
                id="companyName"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="n5-input"
              />
            </div>
            <div>
              <label className="n5-label" htmlFor="contactName">
                Контактное лицо
              </label>
              <input
                id="contactName"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder={name}
                className="n5-input"
              />
            </div>
            <div>
              <label className="n5-label" htmlFor="sellerRegion">
                Регион
              </label>
              <select
                id="sellerRegion"
                value={sellerRegion}
                onChange={(e) => setSellerRegion(e.target.value as Region)}
                className="n5-select"
              >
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
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="n5-label" htmlFor="displayName">
                  Имя / название фонда
                </label>
                <input
                  id="displayName"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="n5-input"
                />
              </div>
              <div>
                <label className="n5-label" htmlFor="buyerContactName">
                  Контактное лицо
                </label>
                <input
                  id="buyerContactName"
                  value={buyerContactName}
                  onChange={(e) => setBuyerContactName(e.target.value)}
                  placeholder={name}
                  className="n5-input"
                />
              </div>
              <div>
                <label className="n5-label" htmlFor="buyerType">
                  Тип покупателя
                </label>
                <select
                  id="buyerType"
                  value={buyerType}
                  onChange={(e) => setBuyerType(e.target.value as BuyerType)}
                  className="n5-select"
                >
                  {BUYER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {BUYER_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="n5-label" htmlFor="checkSizeMin">
                    Чек от, $
                  </label>
                  <input
                    id="checkSizeMin"
                    type="number"
                    min={0}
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
                    value={checkSizeMax}
                    onChange={(e) => setCheckSizeMax(e.target.value)}
                    className="n5-input"
                  />
                </div>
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
          </div>
        )}
      </div>

      {error ? <p className="text-sm text-status-suspended">{error}</p> : null}
      <button type="submit" disabled={loading} className="n5-btn-primary w-full">
        {loading ? "Регистрируем…" : "Создать аккаунт"}
      </button>
    </form>
  );
}
