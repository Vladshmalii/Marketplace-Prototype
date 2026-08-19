// Unified success/error envelope (architecture.md §5.1) + the ApiError used by
// every guard/handler to signal a failure that withGuard converts into a Response.
import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/session";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "INVALID_CREDENTIALS"
  | "FORBIDDEN"
  | "ACCOUNT_SUSPENDED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: Record<string, unknown>;
  readonly clearCookie: boolean;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: Record<string, unknown>,
    clearCookie = false
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.clearCookie = clearCookie;
  }
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data as unknown as object, { status });
}

/** 204 has no body. */
export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export function fail(error: ApiError): NextResponse {
  const res = NextResponse.json(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    },
    { status: error.status }
  );
  if (error.clearCookie) {
    clearSessionCookie(res);
  }
  return res;
}

/** Converts any thrown value into a well-formed error Response. Used by withGuard. */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return fail(err);
  }
  // eslint-disable-next-line no-console
  console.error("[N5Deal] Unhandled error:", err);
  return fail(new ApiError(500, "INTERNAL_ERROR", "Внутренняя ошибка сервера."));
}
