"use client";

import { motion } from "framer-motion";
import { addDays, prettyDate, weekStartOf } from "@/lib/dates";

const WEEKS = 12;
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** Last 12 weeks; intensity = habits done that day. */
export function Heatmap({ counts, today, max }: { counts: Record<string, number>; today: string; max: number }) {
  const start = addDays(weekStartOf(today), -(WEEKS - 1) * 7);
  const cols = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const level = (n: number) => (n <= 0 ? 0 : Math.min(4, Math.ceil((n / Math.max(1, max)) * 4)));
  const shades = ["var(--fill)", "rgba(226,65,43,0.28)", "rgba(226,65,43,0.52)", "rgba(226,65,43,0.78)", "#E2412B"];
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div>
      <div className="flex gap-[5px]" role="img" aria-label={`${total} habits done in the last 12 weeks`}>
        <div className="mr-1 flex flex-col gap-[5px]">
          {DAYS.map((d, i) => (
            <span key={i} className="flex h-[18px] items-center text-[10px] text-label2">
              {i % 2 === 0 ? d : ""}
            </span>
          ))}
        </div>
        {cols.map((week, w) => (
          <div key={w} className="flex flex-1 flex-col gap-[5px]">
            {week.map((date, d) => {
              const future = date > today;
              const n = counts[date] ?? 0;
              return (
                <motion.span
                  key={date}
                  title={future ? undefined : `${prettyDate(date)}: ${n} done`}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: future ? 0.25 : 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30, delay: (w * 7 + d) * 0.004 }}
                  className="aspect-square w-full rounded-[5px]"
                  style={{ background: future ? "transparent" : shades[level(n)], boxShadow: date === today ? "0 0 0 1.5px var(--label)" : undefined }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-caption text-label2">
        Less
        {shades.map((s) => (
          <span key={s} className="h-3 w-3 rounded-[3px]" style={{ background: s }} />
        ))}
        More
      </div>
    </div>
  );
}
