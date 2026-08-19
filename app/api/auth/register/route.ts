// POST /api/auth/register — architecture.md §5.2. Public. SELLER|BUYER only;
// creates User + profile atomically and starts a session.
import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ApiError, ok, toErrorResponse } from "@/lib/api/response";
import { hashPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { setSessionCookie } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/validation/common";
import {
  buyerProfileInputSchema,
  registerSchema,
  sellerProfileInputSchema,
} from "@/lib/validation/auth";

export async function POST(req: NextRequest): Promise<Response> {
  try {
    const body = await parseJsonBody(req, registerSchema);

    const email = body.email.toLowerCase();

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError(409, "CONFLICT", "Пользователь с таким email уже зарегистрирован.");
    }

    const profileParse =
      body.role === "SELLER"
        ? sellerProfileInputSchema.safeParse(body.profile)
        : buyerProfileInputSchema.safeParse(body.profile);

    if (!profileParse.success) {
      throw new ApiError(400, "VALIDATION_ERROR", "Некорректные данные профиля.", {
        profile: profileParse.error.flatten().fieldErrors,
      });
    }

    const passwordHash = await hashPassword(body.password);

    const user = await db.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          name: body.name,
          role: body.role,
        },
      });

      if (body.role === "SELLER") {
        const profile = profileParse.data as Record<string, unknown>;
        await tx.sellerProfile.create({
          data: {
            userId: createdUser.id,
            companyName: profile.companyName as string,
            contactName: profile.contactName as string,
            headline: (profile.headline as string | null) ?? null,
            bio: (profile.bio as string | null) ?? null,
            website: (profile.website as string | null) ?? null,
            phone: (profile.phone as string | null) ?? null,
            region: (profile.region as never) ?? null,
            primaryIndustry: (profile.primaryIndustry as never) ?? null,
          },
        });
      } else {
        const profile = profileParse.data as Record<string, unknown>;
        const industries = Array.from(new Set((profile.industries as string[] | undefined) ?? []));
        const regions = Array.from(new Set((profile.regions as string[] | undefined) ?? []));
        await tx.buyerProfile.create({
          data: {
            userId: createdUser.id,
            displayName: profile.displayName as string,
            contactName: profile.contactName as string,
            headline: (profile.headline as string | null) ?? null,
            bio: (profile.bio as string | null) ?? null,
            website: (profile.website as string | null) ?? null,
            phone: (profile.phone as string | null) ?? null,
            buyerType: (profile.buyerType as never) ?? undefined,
            checkSizeMin: (profile.checkSizeMin as number | undefined) ?? 0,
            checkSizeMax: profile.checkSizeMax as number,
            currency: (profile.currency as string | undefined) ?? "USD",
            acquisitionTimeline: (profile.acquisitionTimeline as string | null) ?? null,
            isPublic: (profile.isPublic as boolean | undefined) ?? true,
            industries: { create: industries.map((industry) => ({ industry: industry as never })) },
            regions: { create: regions.map((region) => ({ region: region as never })) },
          },
        });
      }

      return createdUser;
    });

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    });

    const profile =
      body.role === "SELLER"
        ? await db.sellerProfile.findUnique({ where: { userId: user.id } })
        : await db.buyerProfile.findUnique({
            where: { userId: user.id },
            include: { industries: true, regions: true },
          });

    const res = ok(
      {
        user: { id: user.id, email: user.email, name: user.name, role: user.role, status: user.status },
        profile,
      },
      201
    );
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return toErrorResponse(new ApiError(409, "CONFLICT", "Пользователь с таким email уже зарегистрирован."));
    }
    return toErrorResponse(err);
  }
}
