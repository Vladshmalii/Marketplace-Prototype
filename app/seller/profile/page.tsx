import { ErrorBanner } from "@/components/ErrorBanner";
import { SellerProfileForm } from "@/components/forms/SellerProfileForm";
import { serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { SellerProfile } from "@/components/lib/types";

export const dynamic = "force-dynamic";

export default async function SellerProfilePage() {
  const me = await requireRolePage("SELLER");
  const res = await serverApiFetch<SellerProfile>("/api/sellers/me");

  return (
    <div className="mx-auto max-w-2xl">
      <div className="n5-card p-6">
        <h1 className="text-xl font-semibold text-primary-700">Профиль продавца</h1>
        <p className="mt-1 text-sm text-ink-muted">Эти данные видят покупатели на карточках ваших активов.</p>
        <div className="mt-5">
          {!res.ok || !res.data ? (
            <ErrorBanner message={res.error?.message ?? "Не удалось загрузить профиль."} />
          ) : (
            <SellerProfileForm profile={res.data} disabled={me.user.status !== "ACTIVE"} />
          )}
        </div>
      </div>
    </div>
  );
}
