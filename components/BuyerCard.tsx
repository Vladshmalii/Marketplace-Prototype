import Link from "next/link";
import { ConnectButton } from "@/components/ConnectButton";
import { BUYER_TYPE_LABELS, INDUSTRY_LABELS, REGION_LABELS } from "@/components/lib/enums";
import { formatCompactMoney, truncate } from "@/components/lib/format";
import { BUYER_TYPE_ICONS } from "@/components/lib/industry-icons";
import { normalizeEnumArray, type BuyerProfile } from "@/components/lib/types";

export function BuyerCard({
  buyer,
  userId,
  canConnect = false,
}: {
  buyer: BuyerProfile;
  userId: string;
  canConnect?: boolean;
}) {
  const industries = normalizeEnumArray(buyer.industries, "industry");
  const regions = normalizeEnumArray(buyer.regions, "region");
  const BuyerIcon = BUYER_TYPE_ICONS[buyer.buyerType];

  return (
    <div className="n5-card n5-card-interactive flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-700"
        >
          <BuyerIcon size={22} weight="regular" />
        </div>
        {/* min-w-0 lets the name column shrink/wrap instead of forcing the
            buyer-type chip (or the row itself) past the card's edge. */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/buyers/${userId}`}
              className="rounded text-base font-semibold text-ink hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
            >
              {buyer.displayName}
            </Link>
            <span className="n5-chip shrink-0">{BUYER_TYPE_LABELS[buyer.buyerType] ?? buyer.buyerType}</span>
          </div>
          {buyer.headline ? <p className="text-sm text-ink-muted">{truncate(buyer.headline, 120)}</p> : null}
        </div>
      </div>

      {buyer.bio ? <p className="line-clamp-2 text-sm text-ink-muted">{truncate(buyer.bio, 160)}</p> : null}

      <div className="border-t border-surface-border pt-2">
        <div className="n5-metric-label">Инвестиционный чек</div>
        <div className="n5-metric-value truncate">
          {formatCompactMoney(buyer.checkSizeMin, buyer.currency)} – {formatCompactMoney(buyer.checkSizeMax, buyer.currency)}
        </div>
      </div>

      {industries.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {industries.slice(0, 5).map((i) => (
            <span key={i} className="n5-chip">
              {INDUSTRY_LABELS[i] ?? i}
            </span>
          ))}
        </div>
      ) : null}

      {regions.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {regions.slice(0, 5).map((r) => (
            <span key={r} className="n5-chip">
              {REGION_LABELS[r] ?? r}
            </span>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Link
          href={`/buyers/${userId}`}
          className="rounded text-sm font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
        >
          Подробнее
        </Link>
        {canConnect ? <ConnectButton counterpartyId={userId} label="Написать" /> : null}
      </div>
    </div>
  );
}
