import { MagnifyingGlass } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

export function EmptyState({
  title = "Ничего не найдено",
  description,
  action,
  icon: IconComponent = MagnifyingGlass,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  icon?: Icon;
}) {
  return (
    <div className="n5-card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <IconComponent size={40} weight="regular" aria-hidden="true" className="mb-1 text-ink-faint" />
      <div className="text-base font-semibold text-ink">{title}</div>
      {description ? <p className="max-w-sm text-sm text-ink-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
