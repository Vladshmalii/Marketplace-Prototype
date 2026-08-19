import { notFound } from "next/navigation";
import { AssetForm } from "@/components/forms/AssetForm";
import { AssetStatusActions } from "@/components/seller/AssetStatusActions";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatusBadge } from "@/components/StatusBadge";
import { serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { Asset } from "@/components/lib/types";

export const dynamic = "force-dynamic";

export default async function EditAssetPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRolePage("SELLER");
  const { id } = await params;

  const res = await serverApiFetch<Asset>(`/api/assets/${id}`);
  if (res.status === 404) notFound();
  if (!res.ok || !res.data) {
    return <ErrorBanner message={res.error?.message ?? "Не удалось загрузить актив."} />;
  }
  if (res.data.sellerId !== me.user.id) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="n5-card p-6">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h1 className="text-xl font-semibold text-primary-700">Редактирование актива</h1>
          <StatusBadge kind="asset" status={res.data.status} />
        </div>
        <p className="mb-2 text-sm text-ink-muted">{res.data.title}</p>
        <div className="mb-5">
          <AssetStatusActions asset={res.data} />
        </div>
        <AssetForm mode="edit" asset={res.data} />
      </div>
    </div>
  );
}
