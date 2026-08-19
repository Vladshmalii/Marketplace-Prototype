import Link from "next/link";
import { BuyerProfileForm } from "@/components/forms/BuyerProfileForm";
import { ErrorBanner } from "@/components/ErrorBanner";
import { serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { BuyerProfile } from "@/components/lib/types";

export const dynamic = "force-dynamic";

export default async function BuyerProfilePage() {
  const me = await requireRolePage("BUYER");
  const res = await serverApiFetch<BuyerProfile>("/api/buyers/me");

  return (
    <div className="mx-auto max-w-2xl">
      <div className="n5-card p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-primary-700">Профиль покупателя</h1>
          <Link href="/" className="n5-focus text-sm font-medium text-primary-700 hover:underline">
            Смотреть активы →
          </Link>
        </div>
        <p className="mt-1 text-sm text-ink-muted">Инвест-интересы, которые продавцы увидят в каталоге покупателей.</p>
        <div className="mt-5">
          {!res.ok || !res.data ? (
            <ErrorBanner message={res.error?.message ?? "Не удалось загрузить профиль."} />
          ) : (
            <BuyerProfileForm profile={res.data} disabled={me.user.status !== "ACTIVE"} />
          )}
        </div>
      </div>
    </div>
  );
}
