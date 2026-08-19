"use client";

import { useState, type FormEvent } from "react";
import { apiPost, ApiClientError } from "@/components/lib/client-fetch";
import type { SafeUser } from "@/components/lib/types";

function roleHome(role: string): string {
  if (role === "SELLER") return "/seller/assets";
  if (role === "BUYER") return "/buyer/profile";
  if (role === "PLATFORM_MANAGER") return "/admin";
  return "/";
}

export function LoginForm({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiPost<{ user: SafeUser }>("/api/auth/login", { email, password });
      window.location.href = next && next.startsWith("/") ? next : roleHome(res.user.role);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Не удалось войти.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
      <div>
        <label className="n5-label" htmlFor="password">
          Пароль
        </label>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="n5-input"
          autoComplete="current-password"
        />
      </div>
      {error ? <p className="text-sm text-status-suspended">{error}</p> : null}
      <button type="submit" disabled={loading} className="n5-btn-primary w-full">
        {loading ? "Входим…" : "Войти"}
      </button>
    </form>
  );
}
