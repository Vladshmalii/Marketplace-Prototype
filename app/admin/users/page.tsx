import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Pagination } from "@/components/Pagination";
import { StatusBadge } from "@/components/StatusBadge";
import { UserStatusActions } from "@/components/admin/UserStatusActions";
import { SearchField, SelectField } from "@/components/filters/FilterFields";
import { FilterSidebar } from "@/components/filters/FilterSidebar";
import { ROLE_LABELS } from "@/components/lib/enums";
import { buildQuery, serverApiFetch } from "@/components/lib/server-fetch";
import { requireRolePage } from "@/components/lib/session";
import type { AccountStatus, ListResponse, Role, SafeUser } from "@/components/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
function toStr(v: string | string[] | undefined): string | undefined {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "SELLER", label: ROLE_LABELS.SELLER },
  { value: "BUYER", label: ROLE_LABELS.BUYER },
  { value: "PLATFORM_MANAGER", label: ROLE_LABELS.PLATFORM_MANAGER },
];
const STATUS_OPTIONS: { value: AccountStatus; label: string }[] = [
  { value: "ACTIVE", label: "Активен" },
  { value: "SUSPENDED", label: "Приостановлен" },
  { value: "REMOVED", label: "Удалён" },
];

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const me = await requireRolePage("PLATFORM_MANAGER");
  const sp = await searchParams;

  const q = toStr(sp.q);
  const role = toStr(sp.role);
  const status = toStr(sp.status);
  const page = toStr(sp.page) ?? "1";

  const query = buildQuery({ q, role, status, page, pageSize: 20 });
  const res = await serverApiFetch<ListResponse<SafeUser>>(`/api/admin/users${query}`);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <form method="get" className="lg:w-64">
        <FilterSidebar resetHref="/admin/users" title="Фильтры">
          <SearchField name="q" defaultValue={q} placeholder="Имя, email…" />
          <SelectField label="Роль" name="role" defaultValue={role} options={ROLE_OPTIONS} />
          <SelectField label="Статус" name="status" defaultValue={status} options={STATUS_OPTIONS} />
        </FilterSidebar>
      </form>

      <div className="flex-1 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary-700">Пользователи</h1>
          <p className="text-sm text-ink-muted">{res.ok && res.data ? `Всего: ${res.data.total}` : "Все зарегистрированные аккаунты"}</p>
        </div>

        {!res.ok ? (
          <ErrorBanner message={res.error?.message ?? "Не удалось загрузить пользователей."} />
        ) : res.data && res.data.items.length > 0 ? (
          <>
            <div className="n5-card overflow-x-auto">
              {/* table-fixed + explicit column widths: an auto-layout table resizes its
                  columns to fit each row's content (name/email length, which action
                  buttons a row happens to show), so the whole table visibly reflows
                  row to row and on every action. Fixed widths make every row line up. */}
              <table className="w-full min-w-[820px] table-fixed text-sm">
                <thead className="border-b border-surface-border bg-surface-muted text-left text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="w-[19%] px-4 py-1.5">Имя</th>
                    <th className="w-[22%] px-4 py-1.5">Email</th>
                    <th className="w-[14%] px-4 py-1.5">Роль</th>
                    {/* "Приостановлен" is the longest status label + icon — this column
                        needs real room or the badge (white-space: nowrap) spills into
                        "Действия" instead of wrapping. */}
                    <th className="w-[22%] px-4 py-1.5">Статус</th>
                    <th className="w-[23%] px-4 py-1.5">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {res.data.items.map((u) => (
                    <tr key={u.id} className="border-b border-surface-border last:border-0">
                      <td className="px-4 py-1.5">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="n5-focus block truncate font-medium text-ink hover:text-primary-700 hover:underline"
                          title={u.name}
                        >
                          {u.name}
                        </Link>
                      </td>
                      <td className="truncate px-4 py-1.5 text-ink-muted" title={u.email}>
                        {u.email}
                      </td>
                      <td className="truncate px-4 py-1.5">{ROLE_LABELS[u.role]}</td>
                      <td className="px-4 py-1.5">
                        <StatusBadge kind="account" status={u.status} />
                      </td>
                      <td className="px-4 py-1.5">
                        <UserStatusActions
                          userId={u.id}
                          status={u.status}
                          isSelfOrManager={u.id === me.user.id || u.role === "PLATFORM_MANAGER"}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} searchParams={sp} />
          </>
        ) : (
          <EmptyState title="Пользователи не найдены" />
        )}
      </div>
    </div>
  );
}
