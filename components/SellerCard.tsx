import Link from "next/link";
import { Buildings, ShieldCheck } from "@phosphor-icons/react/ssr";
import { ConnectButton } from "@/components/ConnectButton";
import { INDUSTRY_LABELS, REGION_LABELS } from "@/components/lib/enums";
import { truncate } from "@/components/lib/format";
import { INDUSTRY_ICONS } from "@/components/lib/industry-icons";
import type { SellerProfile } from "@/components/lib/types";

export function SellerCard({
  seller,
  userId,
  canConnect = false,
}: {
  seller: SellerProfile;
  userId: string;
  canConnect?: boolean;
}) {
  const IndustryIcon = seller.primaryIndustry ? INDUSTRY_ICONS[seller.primaryIndustry] : Buildings;

  return (
    <div className="n5-card n5-card-interactive flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700"
        >
          <IndustryIcon size={22} weight="regular" />
        </div>
        {/* min-w-0 lets the name column shrink/wrap instead of forcing the
            "Проверен" badge (or the row itself) past the card's edge. */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/sellers/${userId}`}
              className="rounded text-base font-semibold text-ink hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
            >
              {seller.companyName}
            </Link>
            {seller.isVerified ? (
              <span className="n5-badge shrink-0 bg-primary-50 text-primary-700">
                <ShieldCheck size={12} weight="fill" aria-hidden="true" />
                Проверен
              </span>
            ) : null}
          </div>
          {seller.headline ? <p className="text-sm text-ink-muted">{truncate(seller.headline, 120)}</p> : null}
        </div>
      </div>

      {seller.bio ? <p className="line-clamp-2 text-sm text-ink-muted">{truncate(seller.bio, 160)}</p> : null}

      <div className="flex flex-wrap gap-1.5">
        {seller.primaryIndustry ? <span className="n5-chip">{INDUSTRY_LABELS[seller.primaryIndustry]}</span> : null}
        {seller.region ? <span className="n5-chip">{REGION_LABELS[seller.region]}</span> : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Link
          href={`/sellers/${userId}`}
          className="rounded text-sm font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
        >
          Подробнее
        </Link>
        {canConnect ? <ConnectButton counterpartyId={userId} label="Написать" /> : null}
      </div>
    </div>
  );
}
