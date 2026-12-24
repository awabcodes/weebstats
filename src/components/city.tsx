"use client";

import { motion, useReducedMotion } from "motion/react";

const STEP = 44; // one tower plus its gap
const FLOOR = 14;
const WIDTH = 12 * STEP;
const LETTERS = "JFMAMJJASOND";
export type View = "full" | "low" | { month: number };

/** One tower per month, one lit window per finished show. `view` moves the camera. */
export function City({ months, view = "full", letters = true, className = "" }: { months: number[]; view?: View; letters?: boolean; className?: string }) {
  const still = useReducedMotion();
  const storeys = (n: number, m: number) => Math.ceil(n / 2) + 2 + ((m * 5) % 3);
  const height = Math.max(9, ...months.map(storeys)) * FLOOR + 30;
  const focus = typeof view === "object" ? view.month : null;
  const box = focus === null ? `0 0 ${WIDTH} ${height}` : `${(focus + 0.5) * STEP - 130} 0 260 ${height}`;
  const move = { duration: still ? 0 : 1.3, ease: [0.3, 0.7, 0.2, 1] as const };

  return (
    <motion.div aria-hidden className={`absolute inset-x-0 bottom-0 ${className}`} initial={false} animate={{ y: view === "low" ? "75%" : "0%" }} transition={move}>
      <motion.svg preserveAspectRatio="xMidYMax meet" className="h-full w-full" initial={false} animate={{ viewBox: box }} transition={move}>
        {/* Unlit buildings in the distance, so the city reaches the edges of any screen. */}
        {Array.from({ length: 60 }, (_, i) => {
          const h = 40 + ((i * 47) % 70);
          return <rect key={i} x={(i - 24) * 40} y={height - h} width={((i * 13) % 18) + 24} height={h} fill="#33204a" />;
        })}
        {months.map((n, m) => {
          const h = storeys(n, m) * FLOOR + 24;
          return (
            <motion.g key={m} initial={false} animate={{ opacity: focus === null || focus === m ? 1 : 0.45 }} transition={move}>
              <rect x={m * STEP + 3} y={height - h} width={38} height={h} fill="#120b18" />
              {Array.from({ length: storeys(n, m) * 2 }, (_, w) => (
                <motion.rect key={w} x={m * STEP + 10 + (w % 2) * 14} y={height - h + 6 + Math.floor(w / 2) * FLOOR} width={10} height={7}
                  initial={{ fill: "#2a1a38" }} animate={{ fill: w < n ? ((w + m) % 4 === 0 ? "#7ccad6" : "#e08bc0") : "#2a1a38" }}
                  transition={{ delay: still ? 0 : 0.6 + m * 0.08 + w * 0.03, duration: still ? 0 : 0.2 }} />
              ))}
              {letters && <text x={m * STEP + 22} y={height - 7} textAnchor="middle" fontSize={10} fill="#b096c4">{LETTERS[m]}</text>}
            </motion.g>
          );
        })}
      </motion.svg>
    </motion.div>
  );
}
