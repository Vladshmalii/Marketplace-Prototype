import { notFound } from "next/navigation";
import { Buildings, ShieldCheck } from "@phosphor-icons/react/ssr";
import { AssetCard } from "@/components/AssetCard";
import { ConnectButton } from "@/components/ConnectButton";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { INDUSTRY_LABELS, REGION_LABELS } from "@/components/lib/enums";
import { serverApiFetch } from "@/components/lib/server-fetch";
import { getMe } from "@/components/lib/session";
import type { Asset, SellerProfile } from "@/components/lib/types";

export const dynamic = "force-dynamic";

interface SellerDetail extends SellerProfile {
  userId: string;
  assets?: Asset[];
}

export default async function SellerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [res, me] = await Promise.all([serverApiFetch<SellerDetail>(`/api/sellers/${id}`), getMe()]);

  if (res.status === 404) notFound();
  if (!res.ok || !res.data) {
    return <ErrorBanner message={res.error?.message ?? "Не удалось загрузить продавца."} />;
  }

  const seller = res.data;
  const canConnect = me?.user.role === "BUYER" && me.user.status === "ACTIVE";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="n5-card space-y-3 p-6 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold text-primary-700">{seller.companyName}</h1>
          {seller.isVerified ? (
            <span className="n5-badge bg-primary-50 text-primary-700">
              <ShieldCheck size={12} weight="fill" aria-hidden="true" />
              Проверен
            </span>
          ) : null}
        </div>
        {seller.headline ? <p className="text-sm text-ink-muted">{seller.headline}</p> : null}
        {seller.bio ? <p className="whitespace-pre-wrap text-sm text-ink">{seller.bio}</p> : null}
        <div className="flex flex-wrap gap-1.5 pt-2">
          {seller.primaryIndustry ? <span className="n5-chip">{INDUSTRY_LABELS[seller.primaryIndustry]}</span> : null}
          {seller.region ? <span className="n5-chip">{REGION_LABELS[seller.region]}</span> : null}
        </div>

        <div className="pt-4">
          <h2 className="n5-section-title">Активы продавца</h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {seller.assets && seller.assets.length > 0 ? (
              seller.assets.map((asset) => <AssetCard key={asset.id} asset={asset} />)
            ) : (
              <EmptyState title="Нет опубликованных активов" icon={Buildings} />
            )}
          </div>
        </div>
      </div>

      <div className="n5-card space-y-3 p-5">
        <h2 className="n5-section-title">Связаться</h2>
        {canConnect ? (
          <ConnectButton counterpartyId={seller.userId} label="Написать продавцу" className="n5-btn-accent w-full" />
        ) : (
          <p className="text-sm text-ink-muted">Связь доступна авторизованным активным покупателям.</p>
        )}
      </div>
    </div>
  );
}
