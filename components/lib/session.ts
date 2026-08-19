// Server-side session helpers for pages (Server Components / layouts).
// Calls GET /api/auth/me (architecture.md §5.2) forwarding cookies.
import { redirect } from "next/navigation";
import { serverApiFetch } from "./server-fetch";
import type { BuyerProfile, Role, SafeUser, SellerProfile } from "./types";

export interface MeResponse {
  user: SafeUser;
  profile: SellerProfile | BuyerProfile | null;
}

export async function getMe(): Promise<MeResponse | null> {
  const res = await serverApiFetch<MeResponse>("/api/auth/me");
  if (!res.ok || !res.data) return null;
  return res.data;
}

/** Redirects anonymous visitors to /login and wrong-role visitors to the home page.
 * SUSPENDED accounts are allowed through (read-only UI + banner); only REMOVED/
 * unauthenticated sessions are redirected, matching the RBAC rules in §4.3. */
export async function requireRolePage(roles: Role | Role[]): Promise<MeResponse> {
  const me = await getMe();
  if (!me) {
    redirect("/login");
  }
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!allowed.includes(me.user.role)) {
    redirect("/");
  }
  return me;
}
