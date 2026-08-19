"use client";

import { useState } from "react";
import { SignOut } from "@phosphor-icons/react/ssr";
import { apiPost } from "@/components/lib/client-fetch";

/** Logs out then forces a full navigation so every dynamic Server Component
 * (nav, dashboards) re-fetches the now-anonymous session. */
export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      await apiPost("/api/auth/logout");
    } finally {
      window.location.href = "/";
    }
  }

  return (
    // Only ever rendered inside the dark navbar: n5-btn-ghost's default hover
    // (light bg + dark text) is meant for light backgrounds and would make the
    // text unreadable here, so override both hover:bg AND hover:text together.
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="n5-btn-ghost text-primary-100 hover:bg-primary-800 hover:text-white focus-visible:ring-accent-400"
    >
      <SignOut size={16} weight="regular" aria-hidden="true" />
      {loading ? "Выход…" : "Выйти"}
    </button>
  );
}
