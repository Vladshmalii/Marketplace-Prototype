// Server-side fetch helper for Server Components calling our own app/api/** routes.
// Route handlers live on the same origin, but Node's fetch needs an absolute URL and
// the incoming request's cookies must be forwarded explicitly (RSC fetch does not do
// this automatically) so that `n5deal_session` reaches the API and SSR sees the same
// session as the browser.
import { headers } from "next/headers";
import type { ApiErrorBody } from "./types";

export interface ServerFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: ApiErrorBody["error"] | null;
}

async function baseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function cookieHeader(): Promise<string> {
  const h = await headers();
  return h.get("cookie") ?? "";
}

/** Low-level fetch that forwards the visitor's cookies and never throws on non-2xx. */
export async function serverApiFetch<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<ServerFetchResult<T>> {
  const url = path.startsWith("http") ? path : `${await baseUrl()}${path}`;
  const cookie = await cookieHeader();
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        ...(init.headers ?? {}),
        cookie,
        ...(init.body ? { "content-type": "application/json" } : {}),
      },
      cache: "no-store",
    });
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: { code: "NETWORK_ERROR", message: "Не удалось связаться с сервером. Попробуйте позже." },
    };
  }

  if (res.status === 204) {
    return { ok: true, status: 204, data: null, error: null };
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const err = (body as ApiErrorBody | null)?.error ?? {
      code: "UNKNOWN",
      message: `Ошибка запроса (${res.status}).`,
    };
    return { ok: false, status: res.status, data: null, error: err };
  }

  return { ok: true, status: res.status, data: body as T, error: null };
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null | string[]>): string {
  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      for (const v of value) {
        if (v !== undefined && v !== null && v !== "") usp.append(key, String(v));
      }
    } else {
      usp.append(key, String(value));
    }
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}
