export interface Metric {
  label: string;
  value: string;
}

/** Compact mini-grid for financial metrics on asset cards / detail pages (skill n5deal-style). */
export function MetricGrid({ metrics, columns = 4 }: { metrics: Metric[]; columns?: 2 | 3 | 4 }) {
  const cols = columns === 2 ? "grid-cols-2" : columns === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4";
  return (
    <div className={`grid ${cols} gap-x-2 gap-y-3 border-t border-surface-border pt-3`}>
      {metrics.map((m) => (
        // min-w-0 overrides the grid item's automatic min-content sizing so a long
        // word (e.g. a translated region name) wraps/truncates within its own
        // column instead of forcing the whole grid — and the card — wider.
        <div key={m.label} className="min-w-0">
          <div className="n5-metric-label truncate" title={m.label}>
            {m.label}
          </div>
          <div className="n5-metric-value truncate" title={m.value}>
            {m.value}
          </div>
        </div>
      ))}
    </div>
  );
}
