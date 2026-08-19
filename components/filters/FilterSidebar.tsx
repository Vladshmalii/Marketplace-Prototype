// Generic filter shell shared by the asset listing, buyer/seller directories and
// the Platform Manager tables (skill n5deal-style: left column filters, plain GET
// form so state lives in the URL, no client store).
export function FilterSidebar({
  children,
  resetHref,
  title = "Фильтры",
}: {
  children: React.ReactNode;
  resetHref: string;
  title?: string;
}) {
  return (
    <aside className="n5-card sticky top-4 h-fit w-full shrink-0 space-y-4 p-4 lg:w-64">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{title}</h2>
        <a href={resetHref} className="n5-focus text-xs font-medium text-primary-600 hover:underline">
          Сбросить
        </a>
      </div>
      {children}
      <button type="submit" className="n5-btn-primary w-full">
        Применить
      </button>
    </aside>
  );
}
