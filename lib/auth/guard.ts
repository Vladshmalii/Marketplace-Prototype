// RBAC guard helpers (architecture.md §4.1, skill `rbac`).
// The JWT payload's role/status are only a cache for fast checks/nav rendering;
// the authoritative value is always re-read from the DB on every protected request
// so that suspend/remove take effect immediately (schema.prisma comment on User).
import type { NextRequest } from "next/server";
import type { AccountStatus, Role } from "@prisma/client";
import { db } from "@/lib/db";
import { ApiError, toErrorResponse } from "@/lib/api/response";
import { getSessionTokenFromRequest } from "@/lib/auth/session";
import { verifySessionToken } from "@/lib/auth/jwt";

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: AccountStatus;
}

export interface Session {
  user: SafeUser;
}

/** Never select passwordHash — architecture.md §5.1: "В ответах API никогда не отдаётся passwordHash." */
export const SAFE_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  status: true,
} as const;

/** Reads the cookie, verifies the JWT, reloads the User from the DB. Never throws. */
export async function getSession(req: NextRequest): Promise<Session | null> {
  const token = getSessionTokenFromRequest(req);
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await db.user.findUnique({
    where: { id: payload.sub },
    select: SAFE_USER_SELECT,
  });
  if (!user) return null;

  return { user };
}

/**
 * Requires a valid session. Throws 401 UNAUTHENTICATED if there is none.
 * If the account is REMOVED, the session is invalidated immediately: 401 +
 * clearCookie (architecture.md §8 risk #8), even though the token itself is valid.
 */
export async function requireAuth(req: NextRequest): Promise<Session> {
  const session = await getSession(req);
  if (!session) {
    throw new ApiError(401, "UNAUTHENTICATED", "Требуется аутентификация.");
  }
  if (session.user.status === "REMOVED") {
    throw new ApiError(401, "UNAUTHENTICATED", "Сессия недействительна.", undefined, true);
  }
  return session;
}

export function requireRole(user: SafeUser, roles: Role[]): void {
  if (!roles.includes(user.role)) {
    throw new ApiError(403, "FORBIDDEN", "Недостаточно прав для выполнения действия.");
  }
}

export function requireActive(user: SafeUser): void {
  if (user.status !== "ACTIVE") {
    throw new ApiError(
      403,
      "ACCOUNT_SUSPENDED",
      "Ваш аккаунт приостановлен. Обратитесь к администратору платформы."
    );
  }
}

/**
 * Owner check for resources whose existence is already public knowledge to the
 * caller (e.g. a published asset). Use a plain ApiError(404, "NOT_FOUND", ...)
 * instead when the resource is private (architecture.md §4.4).
 */
export function requireOwnership(userId: string, ownerId: string): void {
  if (userId !== ownerId) {
    throw new ApiError(403, "FORBIDDEN", "Недостаточно прав для выполнения действия.");
  }
}

export interface GuardOptions {
  /** Allowed roles. Omit to allow any authenticated role. */
  roles?: Role[];
  /** Throws 403 ACCOUNT_SUSPENDED if the account is not ACTIVE. Use for every mutation. */
  requireActiveStatus?: boolean;
  /**
   * Marks the route as publicly reachable without a session. The handler still
   * receives `session` (possibly null) so it can branch on "is the caller the
   * owner / a Platform Manager" for partially-public resources such as assets.
   */
  public?: boolean;
}

type RouteContext<P> = { params: Promise<P> };

type GuardedHandler<P> = (
  req: NextRequest,
  ctx: { params: P; session: Session | null }
) => Promise<Response>;

/**
 * Wraps a route handler with auth/role/status checks and uniform error handling.
 * Applied to every route in app/api/** (architecture.md §4.1).
 */
export function withGuard<P extends Record<string, string> = Record<string, never>>(
  handler: GuardedHandler<P>,
  options: GuardOptions = {}
) {
  // The second parameter's TS type must be a required, non-optional `RouteContext<P>`
  // (no `routeCtx?:`, no default value) — Next.js 15's generated route-type checker
  // (`.next/types/**/route.ts`) rejects an optional/undefined-typed second argument on
  // dynamic `[id]` routes during `next build`. At runtime Next.js's route module always
  // calls handlers with a `{ params }` context object (params itself is `undefined` for
  // static routes), so this stays safe without a default.
  return async (req: NextRequest, routeCtx: RouteContext<P>): Promise<Response> => {
    try {
      const params = (await routeCtx?.params) ?? ({} as P);

      let session = await getSession(req);

      if (!options.public) {
        if (!session) {
          throw new ApiError(401, "UNAUTHENTICATED", "Требуется аутентификация.");
        }
        if (session.user.status === "REMOVED") {
          throw new ApiError(401, "UNAUTHENTICATED", "Сессия недействительна.", undefined, true);
        }
        if (options.roles) {
          requireRole(session.user, options.roles);
        }
        if (options.requireActiveStatus) {
          requireActive(session.user);
        }
      } else if (session && session.user.status === "REMOVED") {
        // Public route: treat a removed caller as anonymous rather than erroring.
        session = null;
      }

      return await handler(req, { params, session });
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}
