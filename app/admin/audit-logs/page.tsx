import { ClipboardText } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Pagination } from "@/components/Pagination";
import { SelectField } from "@/components/filters/FilterFields";
import { FilterSidebar } from "@/components/filters/FilterSidebar";
import { AUDIT_ACTION_LABELS, AUDIT_TARGET_TYPE_LABELS } from "@/components/lib/enums";
import { formatDateTime } from "@/components/lib/format";
import { buildQuery, serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { AuditLog, AuditTargetType, ListResponse } from "@/components/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
function toStr(v: string | string[] | undefined): string | undefined {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

const TARGET_OPTIONS: { value: AuditTargetType; label: string }[] = [
  { value: "USER", label: AUDIT_TARGET_TYPE_LABELS.USER },
  { value: "ASSET", label: AUDIT_TARGET_TYPE_LABELS.ASSET },
];

export default async function AdminAuditLogsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRolePage("PLATFORM_MANAGER");
  const sp = await searchParams;

  const targetType = toStr(sp.targetType);
  const targetId = toStr(sp.targetId);
  const page = toStr(sp.page) ?? "1";

  const query = buildQuery({ targetType, targetId, page, pageSize: 25 });
  const res = await serverApiFetch<ListResponse<AuditLog>>(`/api/admin/audit-logs${query}`);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <form method="get" className="lg:w-64">
        <FilterSidebar resetHref="/admin/audit-logs" title="Фильтры">
          <SelectField label="Тип объекта" name="targetType" defaultValue={targetType} options={TARGET_OPTIONS} />
        </FilterSidebar>
      </form>

      <div className="flex-1 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary-700">Журнал модерации</h1>
          <p className="text-sm text-ink-muted">{res.ok && res.data ? `Записей: ${res.data.total}` : "Действия менеджеров платформы"}</p>
        </div>

        {!res.ok ? (
          <ErrorBanner message={res.error?.message ?? "Не удалось загрузить журнал."} />
        ) : res.data && res.data.items.length > 0 ? (
          <>
            <div className="n5-card overflow-x-auto">
              {/* table-fixed + explicit widths: see /admin/users for why — free-text
                  columns (объект/изменение/комментарий) still wrap normally, they
                  just wrap within a stable column width instead of resizing it. */}
              <table className="w-full min-w-[760px] table-fixed text-sm">
                <thead className="border-b border-surface-border bg-surface-muted text-left text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="w-[16%] px-4 py-1.5">Дата</th>
                    <th className="w-[15%] px-4 py-1.5">Действие</th>
                    <th className="w-[15%] px-4 py-1.5">Объект</th>
                    <th className="w-[18%] px-4 py-1.5">Изменение</th>
                    <th className="w-[13%] px-4 py-1.5">Автор</th>
                    <th className="w-[23%] px-4 py-1.5">Комментарий</th>
                  </tr>
                </thead>
                <tbody>
                  {res.data.items.map((log) => (
                    <tr key={log.id} className="border-b border-surface-border last:border-0 align-top">
                      {/* Never truncated: an exact moderation timestamp is the whole
                          point of an audit log. */}
                      <td className="whitespace-nowrap px-4 py-1.5 text-ink-muted">{formatDateTime(log.createdAt)}</td>
                      <td className="truncate px-4 py-1.5">{AUDIT_ACTION_LABELS[log.action] ?? log.action}</td>
                      <td className="truncate px-4 py-1.5 text-ink-muted" title={`${AUDIT_TARGET_TYPE_LABELS[log.targetType] ?? log.targetType} · ${log.targetId}`}>
                        {AUDIT_TARGET_TYPE_LABELS[log.targetType] ?? log.targetType} · {log.targetId}
                      </td>
                      <td className="break-words px-4 py-1.5 text-ink-muted">
                        {log.previousValue ?? "—"} → {log.newValue ?? "—"}
                      </td>
                      <td className="truncate px-4 py-1.5 text-ink-muted" title={log.actor?.name ?? log.actorId}>
                        {log.actor?.name ?? log.actorId}
                      </td>
                      <td className="break-words px-4 py-1.5 text-ink-muted">{log.note ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} searchParams={sp} />
          </>
        ) : (
          <EmptyState title="Записей пока нет" icon={ClipboardText} />
        )}
      </div>
    </div>
  );
}
