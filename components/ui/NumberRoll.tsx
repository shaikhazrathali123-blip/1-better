"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { springSoft } from "@/lib/motion";
import { cn } from "@/lib/utils";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function Digit({ d }: { d: number }) {
  return (
    <span className="relative inline-block overflow-hidden" style={{ height: "1em", lineHeight: 1 }}>
      <span className="invisible">0</span>
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col"
        initial={false}
        animate={{ y: `${-d}em` }}
        transition={springSoft}
      >
        {DIGITS.map((n) => (
          <span key={n} className="block text-center" style={{ height: "1em", lineHeight: 1 }}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/** Odometer-style roll when the number changes. Tabular figures. */
export function NumberRoll({ value, className, suffix }: { value: number; className?: string; suffix?: string }) {
  const digits = String(Math.max(0, Math.round(value))).split("").map(Number);
  return (
    <span className={cn("tabular inline-flex items-baseline", className)} aria-label={`${value}${suffix ?? ""}`} role="text">
      <span className="inline-flex" aria-hidden>
        {digits.map((d, i) => (
          <Digit key={digits.length - i} d={d} />
        ))}
      </span>
      {suffix && <span aria-hidden>{suffix}</span>}
    </span>
  );
}

/** Counts up from 0 when it scrolls into view (Weekly Wrapped). */
export function CountUp({
  value,
  decimals = 0,
  suffix = "",
  className,
  duration = 1.1,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = value.toFixed(decimals) + suffix;
      return;
    }
    const c = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = v.toFixed(decimals) + suffix),
    });
    return () => c.stop();
  }, [inView, value, decimals, suffix, duration, reduce]);
  return (
    <span ref={ref} className={cn("tabular", className)}>
      {(0).toFixed(decimals) + suffix}
    </span>
  );
}
