// POST /api/auth/logout — architecture.md §5.2. Authenticated (any status).
import { NextRequest, NextResponse } from "next/server";
import { withGuard } from "@/lib/auth/guard";
import { clearSessionCookie } from "@/lib/auth/session";

export const POST = withGuard(async () => {
  const res = new NextResponse(null, { status: 204 });
  clearSessionCookie(res);
  return res;
});
