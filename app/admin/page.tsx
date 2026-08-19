import Link from "next/link";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatsGrid } from "@/components/admin/StatsGrid";
import { serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireRolePage("PLATFORM_MANAGER");
  const res = await serverApiFetch("/api/admin/stats");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-primary-700">Дашборд платформы</h1>
          <p className="text-sm text-ink-muted">Сводные показатели по пользователям, активам и переписке.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/users" className="n5-btn-secondary">
            Пользователи
          </Link>
          <Link href="/admin/assets" className="n5-btn-secondary">
            Активы
          </Link>
          <Link href="/admin/audit-logs" className="n5-btn-secondary">
            Журнал модерации
          </Link>
        </div>
      </div>

      {!res.ok ? <ErrorBanner message={res.error?.message ?? "Не удалось загрузить статистику."} /> : <StatsGrid stats={res.data} />}
    </div>
  );
}
