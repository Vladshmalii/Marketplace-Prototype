import Link from "next/link";
import { ShieldCheck } from "@phosphor-icons/react/ssr";
import { StatusBadge } from "@/components/StatusBadge";
import { MetricGrid } from "@/components/MetricGrid";
import { ASSET_TYPE_LABELS, DEAL_TYPE_LABELS, INDUSTRY_LABELS, REGION_LABELS } from "@/components/lib/enums";
import { formatCompactMoney, truncate } from "@/components/lib/format";
import { INDUSTRY_ICONS } from "@/components/lib/industry-icons";
import type { Asset } from "@/components/lib/types";

export function AssetCard({ asset, showStatus = false }: { asset: Asset; showStatus?: boolean }) {
  const IndustryIcon = INDUSTRY_ICONS[asset.industry];

  return (
    // flex + h-full: the parent listing grid stretches every card to the row's tallest
    // neighbor (CSS Grid's default align-items: stretch); turning this card into a
    // column flexbox lets the metrics/seller block below sit on mt-auto, so that block
    // lands at the same height on every card in a row instead of trailing wherever the
    // title/summary happened to end.
    <Link
      href={`/assets/${asset.id}`}
      className="n5-card n5-card-interactive flex h-full flex-col p-4 hover:border-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2"
    >
      <div className="flex items-start gap-3">
        {/* No photo/document upload in the backend by design (docs/architecture.md);
            a colored industry glyph gives the card a visual anchor instead. */}
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700"
        >
          <IndustryIcon size={22} weight="regular" />
        </div>
        <div className="min-w-0 flex-1">
          {/* min-h reserves space for one badge row even when it doesn't wrap, so cards
              with a short vs. long industry/deal-type label still line up below. */}
          <div className="mb-1.5 flex min-h-[1.75rem] flex-wrap items-center gap-1.5">
            <span className="n5-chip">{INDUSTRY_LABELS[asset.industry] ?? asset.industry}</span>
            {showStatus ? (
              <StatusBadge kind="asset" status={asset.status} />
            ) : (
              <span className="n5-chip">{DEAL_TYPE_LABELS[asset.dealType] ?? asset.dealType}</span>
            )}
          </div>
          {/* min-h reserves 2 lines' worth of height even for a one-line title. */}
          <h3 className="line-clamp-2 min-h-[3rem] text-base font-semibold leading-tight text-ink">{asset.title}</h3>
        </div>
      </div>
      <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm text-ink-muted">
        {truncate(asset.summary ?? asset.description, 140)}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-faint">
        <span className="truncate">{ASSET_TYPE_LABELS[asset.type] ?? asset.type}</span>
        <span>·</span>
        <span className="truncate">{REGION_LABELS[asset.region] ?? asset.region}</span>
        {asset.location ? (
          <>
            <span>·</span>
            <span className="truncate">{asset.location}</span>
          </>
        ) : null}
      </div>
      {/* mt-auto: pins the metrics + seller block to the bottom of the (now equal-height)
          card, so the price/revenue/EBITDA row aligns across every card in the row. */}
      <div className="mt-auto pt-3">
        {/* Region is already shown in the meta line above; keeping this grid to
            money-only figures avoids a translated label fighting for space next
            to monospaced numbers in a narrow 4-column card grid. */}
        <MetricGrid
          columns={3}
          metrics={[
            { label: "Цена", value: formatCompactMoney(asset.askingPrice, asset.currency) },
            { label: "Выручка", value: formatCompactMoney(asset.revenue, asset.currency) },
            { label: "EBITDA", value: formatCompactMoney(asset.ebitda, asset.currency) },
          ]}
        />
        {asset.seller?.companyName ? (
          <div className="mt-3 flex items-center gap-1.5 border-t border-surface-border pt-2 text-xs text-ink-muted">
            <span className="truncate">{asset.seller.companyName}</span>
            {asset.seller.isVerified ? (
              <span className="n5-badge shrink-0 bg-primary-50 text-primary-700">
                <ShieldCheck size={12} weight="fill" aria-hidden="true" />
                Проверен
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
