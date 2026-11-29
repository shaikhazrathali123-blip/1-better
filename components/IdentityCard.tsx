"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Flame, flameTier } from "./Flame";
import { cn } from "@/lib/utils";

const TIER_ACCENTS = [
  ["#7FA650", "#2F8A7A"], // Seed
  ["#2F8A7A", "#9DB8D9"], // Sprout
  ["#E2412B", "#B7282E"], // Builder
  ["#D94A6A", "#7B5EA7"], // Compounder
  ["#E8B04B", "#D98A2B"], // Legend
  ["#E8B04B", "#9DB8D9"], // Legend ✦
] as const;

export interface IdentityCardProps {
  archetype: string;
  levelName: string;
  level: number;
  day: number;
  streak: number;
  name: string;
  statement: string;
  state?: "alive" | "embers";
  interactive?: boolean;
  layoutId?: string;
  className?: string;
  onClick?: () => void;
}

/**
 * A premium collectible card. The holographic sheen and glare follow the
 * pointer or device tilt; the card itself tilts in 3D with springs.
 */
export function IdentityCard({
  archetype,
  levelName,
  level,
  day,
  streak,
  name,
  statement,
  state = "alive",
  interactive = true,
  layoutId,
  className,
  onClick,
}: IdentityCardProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 200, damping: 22 });
  const sy = useSpring(py, { stiffness: 200, damping: 22 });
  const rotateY = useTransform(sx, [0, 1], [-14, 14]);
  const rotateX = useTransform(sy, [0, 1], [12, -12]);
  const holoPos = useMotionTemplate`${useTransform(sx, [0, 1], [0, 100])}% ${useTransform(sy, [0, 1], [0, 100])}%`;
  const glareX = useTransform(sx, [0, 1], [0, 100]);
  const glareY = useTransform(sy, [0, 1], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.35), transparent 45%)`;

  const [a, b] = TIER_ACCENTS[Math.min(level, TIER_ACCENTS.length - 1)]!;
  const legend = level >= 4;

  // Device tilt (iOS asks permission on first tap; see requestTilt).
  useEffect(() => {
    if (!interactive || reduce) return;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      px.set(Math.max(0, Math.min(1, 0.5 + e.gamma / 60)));
      py.set(Math.max(0, Math.min(1, 0.5 + (e.beta - 45) / 60)));
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, [interactive, reduce, px, py]);

  const onMove = (e: React.PointerEvent) => {
    if (!interactive || reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const reset = () => {
    px.set(0.5);
    py.set(0.5);
  };
  const requestTilt = () => {
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof DOE?.requestPermission === "function") void DOE.requestPermission().catch(() => {});
    onClick?.();
  };

  return (
    <div className={cn("[perspective:1000px]", className)}>
      <motion.div
        ref={ref}
        layoutId={layoutId}
        onPointerMove={onMove}
        onPointerLeave={reset}
        onClick={requestTilt}
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="relative aspect-[5/7] w-full cursor-pointer overflow-hidden rounded-[26px] text-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
      >
        {/* Base */}
        <div className="absolute inset-0" style={{ background: `radial-gradient(120% 80% at 50% 0%, ${a}55, transparent 60%), radial-gradient(100% 70% at 50% 110%, ${b}66, transparent 60%), #0E0D0C` }} />
        <div className="absolute inset-0 rounded-[26px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14),inset_0_1px_0_rgba(255,255,255,0.25)]" />

        {/* Holographic sheen */}
        <motion.div
          aria-hidden
          className="absolute inset-0 mix-blend-color-dodge"
          style={{
            backgroundImage:
              "linear-gradient(115deg, transparent 20%, rgba(255,45,120,0.55) 32%, rgba(100,210,255,0.55) 42%, rgba(255,214,10,0.5) 52%, rgba(48,209,88,0.45) 62%, transparent 75%)",
            backgroundSize: "260% 260%",
            backgroundPosition: holoPos,
            opacity: legend ? 0.75 : 0.45,
          }}
        />
        {/* Fine foil lines */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.12] mix-blend-overlay"
          style={{ backgroundImage: "repeating-linear-gradient(135deg, #fff 0 1px, transparent 1px 6px)" }}
        />
        {/* Glare */}
        <motion.div aria-hidden className="absolute inset-0 mix-blend-soft-light" style={{ backgroundImage: glare }} />

        {/* Gold foil inner frame */}
        <div aria-hidden className="absolute inset-[10px] rounded-[18px] shadow-[inset_0_0_0_0.5px_rgba(232,176,75,0.55)]" />

        {/* Content */}
        <div className="relative flex h-full flex-col p-5" style={{ transform: "translateZ(40px)" }}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-[0.32em] text-white/80">37x</span>
            <span
              className="rounded-full px-2.5 py-1 text-caption font-bold text-black"
              style={{ background: `linear-gradient(90deg, ${a}, ${b})` }}
            >
              {levelName}
            </span>
          </div>
          <div className="flex flex-1 items-center justify-center">
            <Flame size={92} tier={flameTier(streak, state)} />
          </div>
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] text-[#E8B04B]">
              <span className="h-px w-5 bg-[#E8B04B]/70" />
              Day {day}
            </div>
            <div className="display mt-1 text-[30px] leading-[1.05]">{archetype}</div>
            <div className="mt-2 line-clamp-2 text-footnote text-white/70">“{statement || "I'm someone who shows up."}”</div>
            <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-3">
              <span className="truncate text-footnote text-white/70">{name}</span>
              <span className="tabular text-footnote font-bold">{streak}-day streak</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

