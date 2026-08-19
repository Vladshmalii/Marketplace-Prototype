import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck } from "@phosphor-icons/react/ssr";
import { ConnectButton } from "@/components/ConnectButton";
import { ErrorBanner } from "@/components/ErrorBanner";
import { MetricGrid } from "@/components/MetricGrid";
import { StatusBadge } from "@/components/StatusBadge";
import { ASSET_TYPE_LABELS, DEAL_TYPE_LABELS, INDUSTRY_LABELS, REGION_LABELS } from "@/components/lib/enums";
import { formatDate, formatMoney, formatNumber } from "@/components/lib/format";
import { getMe } from "@/components/lib/session";
import { serverApiFetch } from "@/components/lib/server-fetch";
import type { Asset } from "@/components/lib/types";

export const dynamic = "force-dynamic";

export default async function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [assetRes, me] = await Promise.all([serverApiFetch<Asset>(`/api/assets/${id}`), getMe()]);

  if (assetRes.status === 404) notFound();
  if (!assetRes.ok || !assetRes.data) {
    return <ErrorBanner message={assetRes.error?.message ?? "Не удалось загрузить актив."} />;
  }

  const asset = assetRes.data;
  const isOwner = me?.user.id === asset.sellerId;
  const canConnect = me?.user.role === "BUYER" && me.user.status === "ACTIVE";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="n5-card space-y-4 p-6 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="n5-chip">{INDUSTRY_LABELS[asset.industry] ?? asset.industry}</span>
          <span className="n5-chip">{ASSET_TYPE_LABELS[asset.type] ?? asset.type}</span>
          <span className="n5-chip">{DEAL_TYPE_LABELS[asset.dealType] ?? asset.dealType}</span>
          <StatusBadge kind="asset" status={asset.status} />
        </div>
        <h1 className="text-2xl font-semibold text-primary-700">{asset.title}</h1>
        {asset.summary ? <p className="text-sm text-ink-muted">{asset.summary}</p> : null}
        <div className="text-sm text-ink-faint">
          {REGION_LABELS[asset.region] ?? asset.region}
          {asset.location ? ` · ${asset.location}` : ""}
          {asset.publishedAt ? ` · Опубликовано ${formatDate(asset.publishedAt)}` : ""}
        </div>

        <MetricGrid
          columns={4}
          metrics={[
            { label: "Цена", value: formatMoney(asset.askingPrice, asset.currency) },
            { label: "Выручка", value: formatMoney(asset.revenue, asset.currency) },
            { label: "EBITDA", value: formatMoney(asset.ebitda, asset.currency) },
            { label: "Сотрудники", value: formatNumber(asset.employeeCount) },
          ]}
        />

        <div>
          <h2 className="n5-section-title">Описание</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{asset.description}</p>
        </div>

        {asset.foundedYear ? <p className="text-sm text-ink-muted">Год основания: {asset.foundedYear}</p> : null}
      </div>

      <div className="space-y-4">
        <div className="n5-card space-y-3 p-5">
          <h2 className="n5-section-title">Продавец</h2>
          {asset.seller ? (
            <div className="space-y-1 text-sm">
              <div className="font-medium text-ink">{asset.seller.companyName ?? "—"}</div>
              {asset.seller.isVerified ? (
                <span className="n5-badge bg-primary-50 text-primary-700">
                  <ShieldCheck size={12} weight="fill" aria-hidden="true" />
                  Проверен
                </span>
              ) : null}
              {asset.seller.region ? <div className="text-ink-muted">{REGION_LABELS[asset.seller.region]}</div> : null}
            </div>
          ) : (
            <p className="text-sm text-ink-muted">Информация о продавце недоступна.</p>
          )}

          {isOwner ? (
            <Link href={`/seller/assets/${asset.id}/edit`} className="n5-btn-secondary w-full">
              Редактировать актив
            </Link>
          ) : canConnect ? (
            <ConnectButton counterpartyId={asset.sellerId} assetId={asset.id} label="Связаться с продавцом" className="n5-btn-accent w-full" />
          ) : !me ? (
            <Link href={`/login?next=/assets/${asset.id}`} className="n5-btn-accent w-full">
              Войти, чтобы связаться
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
