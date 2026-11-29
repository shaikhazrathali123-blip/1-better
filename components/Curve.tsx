"use client";

import { useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ifYouQuit, keepGoing } from "@/lib/curve";

const W = 340;
const H = 210;
const PAD = { l: 8, r: 8, t: 18, b: 26 };
const HORIZON = 365;
const YMAX = keepGoing(HORIZON) * 1.05;

const x = (d: number) => PAD.l + (d / HORIZON) * (W - PAD.l - PAD.r);
const y = (v: number) => H - PAD.b - (v / YMAX) * (H - PAD.t - PAD.b);

function path(fn: (d: number) => number) {
  let s = "";
  for (let d = 0; d <= HORIZON; d += 3) s += `${d === 0 ? "M" : "L"}${x(d).toFixed(1)} ${y(fn(d)).toFixed(1)}`;
  return s;
}

/**
 * The 1% curve: you if you keep going (1.01^d) vs you if you quit (0.99^d).
 * Draws itself; scrub with a finger to read any day.
 */
export function Curve({ days }: { days: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const up = useMemo(() => path(keepGoing), []);
  const down = useMemo(() => path(ifYouQuit), []);
  const area = `${up} L${x(HORIZON)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const d = scrub ?? Math.min(days, HORIZON);

  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setScrub(Math.round(Math.max(0, Math.min(HORIZON, ((px - PAD.l) / (W - PAD.l - PAD.r)) * HORIZON))));
  };

  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <div>
          <div className="text-footnote text-label2">{scrub === null ? "You today" : `Day ${d}`}</div>
          <div className="tabular text-title1 font-bold text-grad-brand">{keepGoing(d).toFixed(2)}×</div>
        </div>
        <div className="text-right">
          <div className="text-footnote text-label2">If you quit</div>
          <div className="tabular text-title3 font-bold text-label2">{ifYouQuit(d).toFixed(2)}×</div>
        </div>
      </div>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none select-none"
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture?.(e.pointerId);
          onMove(e);
        }}
        onPointerMove={onMove}
        onPointerLeave={() => setScrub(null)}
        onPointerUp={(e) => e.pointerType !== "mouse" && setScrub(null)}
        role="img"
        aria-label={`1% curve. After ${days} days you are ${keepGoing(days).toFixed(2)} times better; quitting would leave ${ifYouQuit(days).toFixed(2)}.`}
      >
        <defs>
          <linearGradient id="curve-line" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#E2412B" />
            <stop offset="0.6" stopColor="#B7282E" />
            <stop offset="1" stopColor="#E8B04B" />
          </linearGradient>
          <linearGradient id="curve-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#B7282E" stopOpacity="0.28" />
            <stop offset="1" stopColor="#B7282E" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 90, 180, 270, 365].map((t) => (
          <text key={t} x={x(t)} y={H - 8} fontSize="10" textAnchor={t === 0 ? "start" : t === 365 ? "end" : "middle"} fill="var(--label2)">
            {t === 0 ? "Day 0" : t === 365 ? "1 year" : `${t}d`}
          </text>
        ))}
        <line x1={x(0)} x2={x(HORIZON)} y1={y(1)} y2={y(1)} stroke="var(--separator)" strokeDasharray="2 4" />
        <motion.path d={area} fill="url(#curve-area)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.6, duration: 0.6 }} />
        <motion.path
          d={down}
          fill="none"
          stroke="var(--label3)"
          strokeWidth={2}
          strokeDasharray="4 5"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.path
          d={up}
          fill="none"
          stroke="url(#curve-line)"
          strokeWidth={3.5}
          strokeLinecap="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        />
        {/* Marker */}
        <line x1={x(d)} x2={x(d)} y1={PAD.t - 6} y2={H - PAD.b} stroke="var(--label3)" strokeWidth={1} opacity={scrub === null ? 0 : 1} />
        <circle cx={x(d)} cy={y(ifYouQuit(d))} r={4} fill="var(--label2)" />
        <motion.circle
          cx={x(d)}
          cy={y(keepGoing(d))}
          r={7}
          fill="#fff"
          stroke="#B7282E"
          strokeWidth={3}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: reduce ? 0 : 1.2, type: "spring", stiffness: 500, damping: 20 }}
        />
      </svg>
    </div>
  );
}
