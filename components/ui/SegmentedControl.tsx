"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Editorial tabs: tracked uppercase labels over a hairline, with a
 * vermilion underline that slides between them.
 */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
  className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" className={cn("relative flex h-10 shadow-[inset_0_-1px_0_var(--separator)]", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className="relative flex-1 touch-manipulation text-[11px] font-bold uppercase tracking-[0.22em]"
          >
            <span className={cn("relative transition-colors duration-300", active ? "text-label" : "text-label3")}>{o.label}</span>
            {active && <motion.span layoutId={`seg-${id}`} transition={spring} className="absolute inset-x-[22%] bottom-0 h-[2px] rounded-full bg-accent" />}
          </button>
        );
      })}
    </div>
  );
}
