// JWT signing/verification for the stateless session cookie (architecture.md §3).
// HS256 via `jose`, secret from AUTH_SECRET. The app must not silently run with an
// insecure default in production, so we throw the first time a secret is needed if
// the env var is missing.
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import type { AccountStatus, Role } from "@prisma/client";

export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface SessionTokenPayload extends JWTPayload {
  sub: string;
  email: string;
  role: Role;
  status: AccountStatus;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "AUTH_SECRET is not set. The app cannot issue or verify sessions without it (see docs/architecture.md §7.8)."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: {
  sub: string;
  email: string;
  role: Role;
  status: AccountStatus;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ email: payload.email, role: payload.role, status: payload.status })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_MAX_AGE_SECONDS)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.status !== "string"
    ) {
      return null;
    }
    return payload as SessionTokenPayload;
  } catch {
    return null;
  }
}
