import { notFound } from "next/navigation";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatusBadge } from "@/components/StatusBadge";
import { StatsGrid } from "@/components/admin/StatsGrid";
import { UserStatusActions } from "@/components/admin/UserStatusActions";
import { AUDIT_ACTION_LABELS, ROLE_LABELS } from "@/components/lib/enums";
import { formatDateTime } from "@/components/lib/format";
import { serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { AuditLog, SafeUser } from "@/components/lib/types";

export const dynamic = "force-dynamic";

interface AdminUserDetail {
  user: SafeUser;
  profile?: unknown;
  counts?: unknown;
  auditLogs?: AuditLog[];
}

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRolePage("PLATFORM_MANAGER");
  const { id } = await params;

  const res = await serverApiFetch<AdminUserDetail>(`/api/admin/users/${id}`);
  if (res.status === 404) notFound();
  if (!res.ok || !res.data) {
    return <ErrorBanner message={res.error?.message ?? "Не удалось загрузить пользователя."} />;
  }

  const { user, profile, counts, auditLogs } = res.data;

  return (
    <div className="space-y-6">
      <div className="n5-card space-y-3 p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold text-primary-700">{user.name}</h1>
            <p className="truncate text-sm text-ink-muted">
              {user.email} · {ROLE_LABELS[user.role]}
            </p>
          </div>
          <div className="shrink-0">
            <StatusBadge kind="account" status={user.status} />
          </div>
        </div>
        <UserStatusActions userId={user.id} status={user.status} isSelfOrManager={user.id === me.user.id || user.role === "PLATFORM_MANAGER"} />
      </div>

      {counts ? (
        <div>
          <h2 className="n5-section-title mb-2">Счётчики</h2>
          <StatsGrid stats={counts} />
        </div>
      ) : null}

      {profile ? (
        <div className="n5-card p-6">
          <h2 className="n5-section-title mb-2">Профиль</h2>
          <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-ink-muted">{JSON.stringify(profile, null, 2)}</pre>
        </div>
      ) : null}

      <div className="n5-card p-6">
        <h2 className="n5-section-title mb-3">Последние действия модерации</h2>
        {auditLogs && auditLogs.length > 0 ? (
          <ul className="space-y-2 text-sm">
            {auditLogs.map((log) => (
              <li key={log.id} className="border-b border-surface-border pb-2 last:border-0">
                <span className="font-medium text-ink">{AUDIT_ACTION_LABELS[log.action] ?? log.action}</span>{" "}
                <span className="text-ink-faint">{formatDateTime(log.createdAt)}</span>
                {log.note ? <p className="text-ink-muted">{log.note}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">Записей пока нет.</p>
        )}
      </div>
    </div>
  );
}
