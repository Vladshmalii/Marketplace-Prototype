import { ArrowLeft, ArrowRight } from "@phosphor-icons/react/ssr";

function pageHref(baseParams: URLSearchParams, page: number): string {
  const usp = new URLSearchParams(baseParams);
  usp.set("page", String(page));
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}

/** URL-driven pagination (no client state): links preserve all other search params. */
export function Pagination({
  page,
  pageSize,
  total,
  searchParams,
}: {
  page: number;
  pageSize: number;
  total: number;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page") continue;
    if (Array.isArray(value)) {
      value.forEach((v) => usp.append(key, v));
    } else if (value !== undefined) {
      usp.append(key, value);
    }
  }

  const from = Math.max(1, page - 2);
  const to = Math.min(totalPages, page + 2);
  const pages = Array.from({ length: to - from + 1 }, (_, i) => from + i);

  return (
    <nav className="flex items-center justify-center gap-1 py-4" aria-label="Пагинация">
      <a
        href={pageHref(usp, Math.max(1, page - 1))}
        aria-disabled={page <= 1}
        aria-label="Предыдущая страница"
        className={`n5-btn-secondary min-h-11 min-w-11 ${page <= 1 ? "pointer-events-none opacity-40" : ""}`}
      >
        <ArrowLeft size={16} weight="regular" aria-hidden="true" />
        <span className="hidden sm:inline">Назад</span>
      </a>
      {from > 1 ? <span className="px-1 text-ink-faint">…</span> : null}
      {pages.map((p) => (
        <a
          key={p}
          href={pageHref(usp, p)}
          aria-label={`Страница ${p}`}
          aria-current={p === page ? "page" : undefined}
          className={`n5-btn flex min-h-11 min-w-11 ${
            p === page ? "bg-primary-700 text-white" : "n5-btn-ghost border border-surface-border"
          }`}
        >
          {p}
        </a>
      ))}
      {to < totalPages ? <span className="px-1 text-ink-faint">…</span> : null}
      <a
        href={pageHref(usp, Math.min(totalPages, page + 1))}
        aria-disabled={page >= totalPages}
        aria-label="Следующая страница"
        className={`n5-btn-secondary min-h-11 min-w-11 ${page >= totalPages ? "pointer-events-none opacity-40" : ""}`}
      >
        <span className="hidden sm:inline">Вперёд</span>
        <ArrowRight size={16} weight="regular" aria-hidden="true" />
      </a>
    </nav>
  );
}
