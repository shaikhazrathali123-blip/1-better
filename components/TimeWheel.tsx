"use client";

import { useEffect, useRef } from "react";
import { vibrate } from "@/lib/utils";

const ITEM = 40;
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

function Column({ values, value, onChange, label }: { values: string[]; value: string; onChange: (v: string) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef(value);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    const i = values.indexOf(value);
    if (el && i >= 0 && Math.abs(el.scrollTop - i * ITEM) > 2) el.scrollTo({ top: i * ITEM });
  }, [value, values]);

  return (
    <div className="relative h-[200px] flex-1">
      <div
        ref={ref}
        role="listbox"
        aria-label={label}
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.max(0, Math.min(values.length - 1, Math.round(el.scrollTop / ITEM)));
          const v = values[i]!;
          if (v !== last.current) {
            last.current = v;
            vibrate(3);
          }
          clearTimeout(settle.current);
          settle.current = setTimeout(() => onChange(v), 90);
        }}
        onKeyDown={(e) => {
          const i = values.indexOf(value);
          if (e.key === "ArrowDown") onChange(values[Math.min(values.length - 1, i + 1)]!);
          if (e.key === "ArrowUp") onChange(values[Math.max(0, i - 1)]!);
        }}
        className="no-scrollbar h-full snap-y snap-mandatory overflow-y-scroll [mask-image:linear-gradient(transparent,black_30%,black_70%,transparent)]"
        style={{ paddingBlock: 80 }}
      >
        {values.map((v) => (
          <div
            key={v}
            role="option"
            aria-selected={v === value}
            className="tabular flex snap-center items-center justify-center text-title2"
            style={{ height: ITEM, fontWeight: v === value ? 700 : 400, opacity: v === value ? 1 : 0.45 }}
          >
            {v}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Wheel-style "HH:mm" picker (24h, 5-minute steps) using scroll-snap. */
export function TimeWheel({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h, m] = value.split(":") as [string, string];
  const mm = MINUTES.includes(m) ? m : String(Math.round(Number(m) / 5) * 5 % 60).padStart(2, "0");
  return (
    <div className="relative flex items-center rounded-card bg-fill px-6">
      <div aria-hidden className="pointer-events-none absolute inset-x-3 top-1/2 h-10 -translate-y-1/2 rounded-[10px] bg-label/[0.06]" />
      <Column label="Hour" values={HOURS} value={h} onChange={(v) => onChange(`${v}:${mm}`)} />
      <span className="text-title2 font-bold">:</span>
      <Column label="Minute" values={MINUTES} value={mm} onChange={(v) => onChange(`${h}:${v}`)} />
    </div>
  );
}
