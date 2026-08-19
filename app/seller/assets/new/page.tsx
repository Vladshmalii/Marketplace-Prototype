import { AssetForm } from "@/components/forms/AssetForm";
import { requireRolePage } from "@/components/lib/session";

export const dynamic = "force-dynamic";

export default async function NewAssetPage() {
  await requireRolePage("SELLER");

  return (
    <div className="mx-auto max-w-3xl">
      <div className="n5-card p-6">
        <h1 className="text-xl font-semibold text-primary-700">Новый актив</h1>
        <p className="mt-1 text-sm text-ink-muted">Заполните карточку сделки. Черновик виден только вам.</p>
        <div className="mt-5">
          <AssetForm mode="create" />
        </div>
      </div>
    </div>
  );
}
