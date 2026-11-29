"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { springLarge } from "@/lib/motion";

/**
 * Daily progress as an ensō: a hairline circle with a vermilion → gold
 * brush stroke that grows; turns full kin gold when the day is complete.
 */
export function ProgressRing({
  value,
  size = 280,
  stroke = 4,
  complete,
  children,
}: {
  value: number; // 0..1
  size?: number;
  stroke?: number;
  from?: string;
  to?: string;
  complete?: boolean;
  children?: React.ReactNode;
}) {
  const id = useId().replace(/:/g, "");
  const r = (size - stroke * 4) / 2;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={complete ? "#F3D9A0" : "#B7282E"} />
            <stop offset="0.55" stopColor={complete ? "#E8B04B" : "#E2412B"} />
            <stop offset="1" stopColor={complete ? "#B97C2A" : "#E8B04B"} />
          </linearGradient>
        </defs>
        {/* hairline track + 12 hour-like ticks for an editorial dial */}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--separator)" strokeWidth={1} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const r1 = r + stroke * 1.6;
          const r2 = r1 + (i % 3 === 0 ? 7 : 4);
          return (
            <line
              key={i}
              x1={+(size / 2 + Math.cos(a) * r1).toFixed(2)}
              y1={+(size / 2 + Math.sin(a) * r1).toFixed(2)}
              x2={+(size / 2 + Math.cos(a) * r2).toFixed(2)}
              y2={+(size / 2 + Math.sin(a) * r2).toFixed(2)}
              stroke="var(--label3)"
              strokeWidth={i % 3 === 0 ? 1.2 : 0.8}
            />
          );
        })}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#g${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: v === 0 ? 0.0001 : v, opacity: v === 0 ? 0 : 1 }}
          transition={springLarge}
          style={{ filter: complete ? "drop-shadow(0 0 12px rgba(232,176,75,0.7))" : "drop-shadow(0 0 8px rgba(226,65,43,0.45))" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
