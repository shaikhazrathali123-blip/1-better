"use client";

import { motion } from "framer-motion";
import { Camera, Check, Crown, Flame, Lock, Medal, RefreshCw, Star, Timer, Trophy, Zap, type LucideIcon } from "lucide-react";
import { BADGES } from "@/lib/badge-defs";
import { listContainer, listItem } from "@/lib/motion";

const ICONS: Record<string, LucideIcon> = { Camera, Check, Crown, Flame, Medal, RefreshCw, Star, Timer, Trophy, Zap };

export function BadgeGrid({ earned }: { earned: Array<{ kind: string; earnedAt: string }> }) {
  const have = new Map(earned.map((e) => [e.kind, e.earnedAt]));
  return (
    <motion.div variants={listContainer} initial="hidden" animate="show" className="grid grid-cols-3 gap-3">
      {BADGES.map((b) => {
        const on = have.has(b.kind);
        const Icon = ICONS[b.icon] ?? Star;
        return (
          <motion.div key={b.kind} variants={listItem} className="card flex flex-col items-center px-2 py-4 text-center" title={b.description}>
            <span
              className="relative flex h-14 w-14 items-center justify-center rounded-full text-white"
              style={{ background: on ? b.gradient : "var(--fill)", boxShadow: on ? "inset 0 1px 0 rgba(255,255,255,0.35)" : undefined }}
            >
              {on ? <Icon className="h-6 w-6" strokeWidth={2} /> : <Lock className="h-5 w-5 text-label3" strokeWidth={2} />}
            </span>
            <span className={`mt-2 text-footnote font-bold leading-tight ${on ? "" : "text-label2"}`}>{b.title}</span>
            <span className="mt-0.5 text-caption leading-tight text-label2">{b.description}</span>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
