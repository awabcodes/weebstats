"use client";

import { AxisBottom } from "@visx/axis";
import { scaleBand, scaleLinear } from "@visx/scale";
import { BarRounded } from "@visx/shape";
import { useCallback, useState } from "react";

export type Bar = { label: string; value: number; text: string; detail?: string };

const HEIGHT = 220;
const TOP = 22;
const BOTTOM = 28;

/** Vertical bars for things with an order: years, scores, decades. */
export function Columns({ bars, label }: { bars: Bar[]; label: string }) {
  const [width, setWidth] = useState(0);
  const measure = useCallback((el: HTMLDivElement) => {
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={measure} className="relative overflow-x-clip" style={{ height: HEIGHT }}>
      {width > 0 && <Plot bars={bars} label={label} width={width} />}
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>{bars.map((b) => <tr key={b.label}><th scope="row">{b.label}</th><td>{b.text}{b.detail && `, ${b.detail}`}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function Plot({ bars, label, width }: { bars: Bar[]; label: string; width: number }) {
  const [tip, setTip] = useState<{ bar: Bar; x: number; y: number } | null>(null);
  const x = scaleBand({ domain: bars.map((b) => b.label), range: [0, width], padding: 0.25 });
  const y = scaleLinear({ domain: [0, Math.max(1, ...bars.map((b) => b.value))], range: [HEIGHT - BOTTOM, TOP] });
  const w = Math.min(x.bandwidth(), 56);
  const every = Math.ceil(44 / x.step());
  const left = (b: Bar) => x(b.label)! + (x.bandwidth() - w) / 2;
  const peak = bars.find((b) => b.value > 0 && b.value === Math.max(...bars.map((o) => o.value)));

  return (
    <>
      <svg width={width} height={HEIGHT} aria-hidden data-chart={label} onPointerLeave={() => setTip(null)}>
        {bars.map((b) => {
          const h = y(0) - y(b.value);
          const on = tip?.bar.label === b.label;
          return (
            <g key={b.label} onPointerEnter={() => setTip({ bar: b, x: left(b) + w / 2, y: y(b.value) })}>
              <rect x={x(b.label)! - (x.step() - x.bandwidth()) / 2} width={x.step()} height={HEIGHT} fill="transparent" />
              {h > 0 && <BarRounded x={left(b)} y={y(b.value)} width={w} height={h} radius={Math.min(4, h, w / 2)} top fill={on ? "var(--neon)" : "var(--chart-3)"} />}
              {b === peak && !on && (
                <text x={left(b) + w / 2} y={y(b.value) - 7} textAnchor="middle" className="fill-foreground text-xs">{b.text}</text>
              )}
            </g>
          );
        })}
        <AxisBottom scale={x} top={HEIGHT - BOTTOM} hideTicks stroke="var(--border)"
          tickValues={bars.filter((_, i) => i % every === 0).map((b) => b.label)}
          tickLabelProps={{ fill: "var(--muted-foreground)", fontSize: 12, textAnchor: "middle", fontFamily: "inherit" }} />
      </svg>
      {tip && (
        <div className="pointer-events-none absolute z-10 w-max max-w-48 rounded-md border border-input bg-popover px-2.5 py-1.5 text-xs"
          style={{ left: Math.min(Math.max(tip.x, 70), Math.max(70, width - 70)), top: tip.y, transform: `translate(-50%, ${tip.y < 70 ? "8px" : "calc(-100% - 8px)"})` }}>
          <b className="block font-medium">{tip.bar.label}: {tip.bar.text}</b>
          {tip.bar.detail}
        </div>
      )}
    </>
  );
}
