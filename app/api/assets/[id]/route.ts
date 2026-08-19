// GET/PATCH/DELETE /api/assets/:id — architecture.md §5.3 + §2.4 (status lifecycle)
// + §4.4 (ownership: 404 for private resources, 403 for publicly-known ones).
import { NextRequest } from "next/server";
import { AssetStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { withGuard } from "@/lib/auth/guard";
import { ApiError, ok } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/validation/common";
import { assetUpdateSchema } from "@/lib/validation/asset";
import {
  ASSET_LIST_SELLER_BRIEF,
  ASSET_STATUS_TRANSITIONS,
  PUBLIC_ASSET_STATUSES,
  toAssetDto,
} from "@/lib/assets/query";

type Params = { id: string };

export const GET = withGuard<Params>(
  async (_req, { params, session }) => {
    const asset = await db.asset.findUnique({
      where: { id: params.id },
      include: { seller: ASSET_LIST_SELLER_BRIEF },
    });
    if (!asset) {
      throw new ApiError(404, "NOT_FOUND", "Актив не найден.");
    }

    const isOwner = session?.user.id === asset.sellerId;
    const isPM = session?.user.role === "PLATFORM_MANAGER";
    const isPublicStatus = PUBLIC_ASSET_STATUSES.includes(asset.status);
    const sellerActive = asset.seller.status === "ACTIVE";
    const viewableByPublic = isPublicStatus && sellerActive;

    if (!viewableByPublic && !isOwner && !isPM) {
      throw new ApiError(404, "NOT_FOUND", "Актив не найден.");
    }

    return ok(toAssetDto(asset));
  },
  { public: true }
);

async function loadOwnedAssetOr404Or403(assetId: string, userId: string) {
  const asset = await db.asset.findUnique({ where: { id: assetId } });
  if (!asset) {
    throw new ApiError(404, "NOT_FOUND", "Актив не найден.");
  }
  if (asset.sellerId !== userId) {
    // Public-status assets are already known to exist to any caller; DRAFT/ARCHIVED
    // ones are private and their existence must not be revealed (architecture.md §4.4).
    if (PUBLIC_ASSET_STATUSES.includes(asset.status)) {
      throw new ApiError(403, "FORBIDDEN", "Недостаточно прав для выполнения действия.");
    }
    throw new ApiError(404, "NOT_FOUND", "Актив не найден.");
  }
  return asset;
}

export const PATCH = withGuard<Params>(
  async (req, { params, session }) => {
    const asset = await loadOwnedAssetOr404Or403(params.id, session!.user.id);
    const body = await parseJsonBody(req, assetUpdateSchema);

    let publishedAt = asset.publishedAt;
    if (body.status && body.status !== asset.status) {
      const allowed = ASSET_STATUS_TRANSITIONS[asset.status as AssetStatus] ?? [];
      if (!allowed.includes(body.status)) {
        throw new ApiError(
          409,
          "CONFLICT",
          `Недопустимый переход статуса актива: ${asset.status} → ${body.status}.`
        );
      }
      if (body.status === "ACTIVE" && !publishedAt) {
        // architecture.md §8 risk #6: set publishedAt only on the first ACTIVE transition.
        publishedAt = new Date();
      }
    }

    const updated = await db.asset.update({
      where: { id: asset.id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.summary !== undefined ? { summary: body.summary } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.type !== undefined ? { type: body.type } : {}),
        ...(body.dealType !== undefined ? { dealType: body.dealType } : {}),
        ...(body.industry !== undefined ? { industry: body.industry } : {}),
        ...(body.region !== undefined ? { region: body.region } : {}),
        ...(body.location !== undefined ? { location: body.location } : {}),
        ...(body.currency !== undefined ? { currency: body.currency } : {}),
        ...(body.askingPrice !== undefined ? { askingPrice: body.askingPrice } : {}),
        ...(body.revenue !== undefined ? { revenue: body.revenue } : {}),
        ...(body.ebitda !== undefined ? { ebitda: body.ebitda } : {}),
        ...(body.employeeCount !== undefined ? { employeeCount: body.employeeCount } : {}),
        ...(body.foundedYear !== undefined ? { foundedYear: body.foundedYear } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        publishedAt,
      },
    });

    return ok(updated);
  },
  { roles: ["SELLER"], requireActiveStatus: true }
);

export const DELETE = withGuard<Params>(
  async (_req, { params, session }) => {
    const asset = await loadOwnedAssetOr404Or403(params.id, session!.user.id);

    const updated = await db.asset.update({
      where: { id: asset.id },
      data: { status: "ARCHIVED" },
    });

    return ok(updated);
  },
  { roles: ["SELLER"], requireActiveStatus: true }
);
