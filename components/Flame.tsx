"use client";

import { useEffect, useId } from "react";
import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { springSoft } from "@/lib/motion";

export type FlameTier = "ember" | "gold" | "blue" | "embers";

/** ember orange → gold at 30+ → blue-white at 100+; embers after one miss. */
export function flameTier(streak: number, state: "alive" | "embers"): FlameTier {
  if (state === "embers") return "embers";
  if (streak >= 100) return "blue";
  if (streak >= 30) return "gold";
  return "ember";
}

/** Grows with the streak, eased so day 1 isn't tiny and day 100 isn't huge. */
export function flameScale(streak: number): number {
  return 0.72 + Math.min(1, Math.log10(1 + streak) / 2) * 0.38;
}

const PALETTES: Record<FlameTier, { outer: [string, string]; mid: [string, string]; core: [string, string]; glow: string }> = {
  ember: { outer: ["#B7282E", "#E2412B"], mid: ["#E2412B", "#EE7A3B"], core: ["#E8B04B", "#FBEBC5"], glow: "#D9472B" },
  gold: { outer: ["#C9852E", "#E8B04B"], mid: ["#E2B04B", "#F3D9A0"], core: ["#FBF0D6", "#FFFFFF"], glow: "#D9A13B" },
  blue: { outer: ["#2E4A7D", "#9DB8D9"], mid: ["#9DB8D9", "#D5E2F0"], core: ["#EEF3F8", "#FFFFFF"], glow: "#9DB8D9" },
  embers: { outer: ["#4A1610", "#9E3A22"], mid: ["#9E3A22", "#C8642F"], core: ["#E0A15E", "#F1CFA0"], glow: "#9E3A22" },
};

const OUTER =
  "M50 2C58 26 86 44 88 78C90 108 72 128 50 128C28 128 10 110 12 82C13 62 26 52 30 34C38 44 40 52 40 62C46 46 50 24 50 2Z";
const MID =
  "M50 40C56 56 74 68 74 92C74 112 63 124 50 124C37 124 26 113 26 96C26 82 34 74 37 62C42 70 44 76 44 84C48 72 51 58 50 40Z";
const CORE =
  "M50 74C54 84 62 92 62 104C62 115 57 122 50 122C43 122 38 116 38 106C38 98 43 92 45 86C47 90 48 93 48 97C50 90 51 82 50 74Z";

/**
 * The living, breathing flame. Layered SVG gradients + a soft glow,
 * flickering on a loop. Bump `flare` to make it flare up.
 */
export function Flame({
  size = 140,
  tier = "ember",
  flare = 0,
  golden = false,
  className,
}: {
  size?: number;
  tier?: FlameTier;
  flare?: number;
  golden?: boolean;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const p = PALETTES[golden && tier !== "blue" ? "gold" : tier];
  const embers = tier === "embers";
  const flareCtl = useAnimationControls();
  const glowCtl = useAnimationControls();

  useEffect(() => {
    if (!flare) return;
    flareCtl.start({ scale: [1, 1.22, 0.98, 1], transition: { duration: 0.7, times: [0, 0.3, 0.7, 1], ease: "easeOut" } });
    glowCtl.start({ opacity: [0.55, 1, 0.55], scale: [1, 1.35, 1], transition: { duration: 0.9, ease: "easeOut" } });
  }, [flare, flareCtl, glowCtl]);

  // Gentle flicker: transform-only keyframes on each layer, offset phases.
  const flicker = (amp: number, dur: number, delay: number) =>
    reduce
      ? {}
      : {
          animate: {
            scaleY: [1, 1 + amp, 1 - amp * 0.6, 1 + amp * 0.4, 1],
            scaleX: [1, 1 - amp * 0.5, 1 + amp * 0.3, 1 - amp * 0.2, 1],
            skewX: [0, -amp * 40, amp * 30, -amp * 10, 0],
          },
          transition: { duration: dur, repeat: Infinity, ease: "easeInOut" as const, delay },
        };

  const amp = embers ? 0.02 : 0.05;
  const h = size * 1.3;

  return (
    <motion.div
      className={className}
      style={{ width: size, height: h, position: "relative" }}
      animate={flareCtl}
      transition={springSoft}
      aria-hidden
    >
      {/* Soft coloured glow */}
      <motion.div
        animate={glowCtl}
        initial={{ opacity: embers ? 0.35 : 0.55 }}
        className="absolute rounded-full"
        style={{
          left: "-30%",
          right: "-30%",
          top: "10%",
          bottom: "-15%",
          background: `radial-gradient(closest-side, ${p.glow}, transparent)`,
          filter: "blur(24px)",
          opacity: embers ? 0.35 : 0.55,
        }}
      />
      <motion.div
        className="absolute inset-0"
        style={{ transformOrigin: "50% 100%" }}
        animate={reduce ? undefined : { opacity: embers ? [0.75, 0.9, 0.75] : 1 }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        <svg viewBox="0 0 100 130" width={size} height={h} style={{ overflow: "visible" }}>
          <defs>
            <linearGradient id={`o${id}`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor={p.outer[0]} />
              <stop offset="1" stopColor={p.outer[1]} />
            </linearGradient>
            <linearGradient id={`m${id}`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor={p.mid[0]} />
              <stop offset="1" stopColor={p.mid[1]} />
            </linearGradient>
            <radialGradient id={`c${id}`} cx="0.5" cy="0.8" r="0.7">
              <stop offset="0" stopColor={p.core[1]} />
              <stop offset="1" stopColor={p.core[0]} />
            </radialGradient>
          </defs>
          <motion.path d={OUTER} fill={`url(#o${id})`} style={{ transformOrigin: "50px 128px" }} {...flicker(amp, 2.4, 0)} />
          <motion.path
            d={MID}
            fill={`url(#m${id})`}
            opacity={0.95}
            style={{ transformOrigin: "50px 124px" }}
            {...flicker(amp * 1.4, 1.9, 0.3)}
          />
          <motion.path d={CORE} fill={`url(#c${id})`} style={{ transformOrigin: "50px 122px" }} {...flicker(amp * 1.8, 1.5, 0.6)} />
        </svg>
      </motion.div>
      {/* Embers: a few floating sparks */}
      {embers &&
        !reduce &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute h-1.5 w-1.5 rounded-full"
            style={{ left: `${35 + i * 15}%`, bottom: "18%", background: "#FDBA74", boxShadow: "0 0 8px #F97316" }}
            animate={{ y: [0, -size * 0.5], opacity: [0, 0.9, 0] }}
            transition={{ duration: 2.6 + i * 0.4, repeat: Infinity, delay: i * 0.9, ease: "easeOut" }}
          />
        ))}
    </motion.div>
  );
}
