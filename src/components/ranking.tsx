import type { Bar } from "./charts";

/** Horizontal bars for named things. Every value is printed, so it needs no tooltip. */
export function Ranking({ bars }: { bars: Bar[] }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <ol className="space-y-3">
      {bars.map((b) => (
        <li key={b.label}>
          <p className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{b.label}</span>
            <span className="shrink-0 text-muted-foreground"><b className="font-medium text-foreground">{b.text}</b>{b.detail && ` · ${b.detail}`}</span>
          </p>
          <div aria-hidden className="mt-1 h-1.5 rounded-r-sm bg-chart-3" style={{ width: `${(b.value / max) * 100}%` }} />
        </li>
      ))}
    </ol>
  );
}
