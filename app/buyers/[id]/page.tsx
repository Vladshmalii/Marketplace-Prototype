import { notFound } from "next/navigation";
import { ConnectButton } from "@/components/ConnectButton";
import { ErrorBanner } from "@/components/ErrorBanner";
import { BUYER_TYPE_LABELS, INDUSTRY_LABELS, REGION_LABELS } from "@/components/lib/enums";
import { formatCompactMoney } from "@/components/lib/format";
import { serverApiFetch } from "@/components/lib/server-fetch";
import { getMe } from "@/components/lib/session";
import { normalizeEnumArray, type BuyerProfile } from "@/components/lib/types";

export const dynamic = "force-dynamic";

interface BuyerDetail extends BuyerProfile {
  userId: string;
}

export default async function BuyerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [res, me] = await Promise.all([serverApiFetch<BuyerDetail>(`/api/buyers/${id}`), getMe()]);

  if (res.status === 404) notFound();
  if (!res.ok || !res.data) {
    return <ErrorBanner message={res.error?.message ?? "Не удалось загрузить покупателя."} />;
  }

  const buyer = res.data;
  const industries = normalizeEnumArray(buyer.industries, "industry");
  const regions = normalizeEnumArray(buyer.regions, "region");
  const canConnect = me?.user.role === "SELLER" && me.user.status === "ACTIVE";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="n5-card space-y-3 p-6 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold text-primary-700">{buyer.displayName}</h1>
          <span className="n5-chip">{BUYER_TYPE_LABELS[buyer.buyerType]}</span>
        </div>
        {buyer.headline ? <p className="text-sm text-ink-muted">{buyer.headline}</p> : null}
        {buyer.bio ? <p className="whitespace-pre-wrap text-sm text-ink">{buyer.bio}</p> : null}

        <div className="border-t border-surface-border pt-3">
          <div className="n5-metric-label">Инвестиционный чек</div>
          <div className="n5-metric-value">
            {formatCompactMoney(buyer.checkSizeMin, buyer.currency)} – {formatCompactMoney(buyer.checkSizeMax, buyer.currency)}
          </div>
        </div>

        {buyer.acquisitionTimeline ? <p className="text-sm text-ink-muted">Горизонт сделки: {buyer.acquisitionTimeline}</p> : null}

        {industries.length > 0 ? (
          <div>
            <div className="n5-metric-label mb-1">Отрасли интереса</div>
            <div className="flex flex-wrap gap-1.5">
              {industries.map((i) => (
                <span key={i} className="n5-chip">
                  {INDUSTRY_LABELS[i] ?? i}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {regions.length > 0 ? (
          <div>
            <div className="n5-metric-label mb-1">Регионы интереса</div>
            <div className="flex flex-wrap gap-1.5">
              {regions.map((r) => (
                <span key={r} className="n5-chip">
                  {REGION_LABELS[r] ?? r}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="n5-card space-y-3 p-5">
        <h2 className="n5-section-title">Связаться</h2>
        {canConnect ? (
          <ConnectButton counterpartyId={buyer.userId} label="Написать покупателю" className="n5-btn-accent w-full" />
        ) : (
          <p className="text-sm text-ink-muted">Связь доступна авторизованным активным продавцам.</p>
        )}
      </div>
    </div>
  );
}
