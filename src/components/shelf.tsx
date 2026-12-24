"use client";

import { useEffect, useRef, useState } from "react";

export type Spine = { id: number; title: string; year: number; date: string; score: number };

const SHADES = [
  { label: "9–10", min: 9, color: "var(--chart-5)" },
  { label: "8", min: 8, color: "var(--chart-4)" },
  { label: "7", min: 7, color: "var(--chart-3)" },
  { label: "5–6", min: 5, color: "var(--chart-2)" },
  { label: "1–4", min: 1, color: "var(--chart-1)" },
];
const shade = (score: number) => SHADES.find((s) => score >= s.min)?.color;

/** One block for every finished Anime that has a date: a unit chart, so nothing is averaged away. */
export function Shelf({ spines }: { spines: Spine[] }) {
  const [on, setOn] = useState<Spine | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // When the years don't fit, start at the most recent one.
  useEffect(() => { scroller.current?.scrollTo({ left: scroller.current.scrollWidth }); }, []);
  const first = Math.min(...spines.map((s) => s.year));
  const years = Array.from({ length: Math.max(...spines.map((s) => s.year)) - first + 1 }, (_, i) =>
    spines.filter((s) => s.year === first + i).sort((a, b) => a.date.localeCompare(b.date)));
  const most = Math.max(...years.map((y) => y.length));
  const across = most > 90 ? 6 : most > 36 ? 4 : 3;

  return (
    <figure>
      <div ref={scroller} className="overflow-x-auto pb-2" role="group" aria-label="Shows finished by year" tabIndex={0}>
        <ol className="flex min-w-fit items-end gap-2 sm:gap-3" onPointerLeave={() => setOn(null)}>
          {years.map((shows, i) => (
            <li key={first + i} className="flex-1">
              <ul className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${across}, 1fr)`, transform: "scaleY(-1)" }}>
                {shows.map((s) => (
                  <li key={s.id} onPointerEnter={() => setOn(s)}
                    className="h-3 min-w-2.5 rounded-[2px] border border-chart-2 data-[on=true]:border-neon data-[on=true]:bg-neon sm:h-5"
                    data-on={on?.id === s.id} style={on?.id === s.id ? undefined : { background: shade(s.score), borderColor: s.score > 4 ? "transparent" : undefined }} />
                ))}
              </ul>
              <p className="mt-2 border-t pt-1 text-center font-heading text-sm font-medium">{first + i}</p>
              <p className="text-center text-xs text-muted-foreground">{shows.length}</p>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <span className="min-h-4">
          {on ? <><b className="font-medium text-foreground">{on.title}</b> · finished {on.date} · {on.score ? `you gave it ${on.score}` : "not scored"}</>
            : "Each block is one show you finished. Point at one to see which."}
        </span>
        <span className="flex flex-wrap items-center gap-3">
          Your score
          {SHADES.toReversed().map((s) => (
            <span key={s.label} className="flex items-center gap-1"><i className="h-2.5 w-3.5 rounded-[1px] border border-chart-2" style={{ background: s.color }} />{s.label}</span>
          ))}
          <span className="flex items-center gap-1"><i className="h-2.5 w-3.5 rounded-[1px] border border-chart-2" />None</span>
        </span>
      </figcaption>
    </figure>
  );
}
