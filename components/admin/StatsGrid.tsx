import { formatNumber } from "@/components/lib/format";

/** Recursively flattens the admin stats payload into label/value pairs so the
 * dashboard renders sensibly regardless of the exact nesting backend picks for
 * GET /api/admin/stats (architecture.md §5.7 leaves the shape unspecified). */
function flatten(obj: unknown, prefix: string[] = []): { label: string; value: number }[] {
  if (obj === null || obj === undefined) return [];
  if (typeof obj === "number") {
    return [{ label: prefix.join(" · "), value: obj }];
  }
  if (typeof obj === "object" && !Array.isArray(obj)) {
    return Object.entries(obj as Record<string, unknown>).flatMap(([key, value]) => flatten(value, [...prefix, humanize(key)]));
  }
  return [];
}

function humanize(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}

export function StatsGrid({ stats }: { stats: unknown }) {
  const entries = flatten(stats);
  if (entries.length === 0) {
    return <p className="text-sm text-ink-muted">Нет данных для отображения.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {entries.map((e) => (
        <div key={e.label} className="n5-card p-4">
          <div className="n5-metric-label">{e.label}</div>
          <div className="mt-1 text-2xl font-semibold text-primary-700 font-tabular">{formatNumber(e.value)}</div>
        </div>
      ))}
    </div>
  );
}
