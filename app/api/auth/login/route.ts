// POST /api/auth/login — architecture.md §5.2 / §3. Public.
// Invalid credentials and REMOVED accounts return the identical 401 response so we
// never leak account existence. SUSPENDED accounts are allowed to log in (read-only UI).
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ApiError, ok, toErrorResponse } from "@/lib/api/response";
import { verifyPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { setSessionCookie } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/validation/common";
import { loginSchema } from "@/lib/validation/auth";

export async function POST(req: NextRequest): Promise<Response> {
  try {
    const body = await parseJsonBody(req, loginSchema);
    const email = body.email.toLowerCase();

    const invalidCredentials = () =>
      new ApiError(401, "INVALID_CREDENTIALS", "Неверный email или пароль.");

    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      throw invalidCredentials();
    }

    const passwordOk = await verifyPassword(body.password, user.passwordHash);
    if (!passwordOk) {
      throw invalidCredentials();
    }

    if (user.status === "REMOVED") {
      // Same response as invalid credentials — do not reveal that the account exists.
      throw invalidCredentials();
    }

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    });

    const res = ok({
      user: { id: user.id, email: user.email, name: user.name, role: user.role, status: user.status },
    });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return toErrorResponse(err);
  }
}
