"use client";

import { useOptimistic, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toggleReaction } from "@/actions/feed";
import { REACTION_KINDS, REACTIONS, type ReactionKind } from "@/lib/reactions";
import { springSnappy } from "@/lib/motion";
import { cn, vibrate } from "@/lib/utils";

const BURST = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return { x: Math.cos(a) * 26, y: Math.sin(a) * 26 };
});

/** Reactions only. Pops with a spring + small particle burst. Counts only for the owner. */
export function ReactionBar({
  postId,
  mine,
  counts,
  initial,
}: {
  postId: string;
  mine: boolean;
  counts?: Partial<Record<ReactionKind, number>>;
  initial: ReactionKind[];
}) {
  const [active, setActive] = useState<ReactionKind[]>(initial);
  const [optimistic, toggle] = useOptimistic(active, (s: ReactionKind[], k: ReactionKind) =>
    s.includes(k) ? s.filter((x) => x !== k) : [...s, k],
  );
  const [bursts, setBursts] = useState<Record<string, number>>({});
  const [, start] = useTransition();

  return (
    <div className="flex items-center gap-2">
      {REACTION_KINDS.map((k) => {
        const on = optimistic.includes(k);
        return (
          <motion.button
            key={k}
            type="button"
            aria-pressed={on}
            aria-label={REACTIONS[k].label}
            whileTap={{ scale: 0.85 }}
            transition={springSnappy}
            disabled={mine}
            onClick={() => {
              vibrate(6);
              if (!on) setBursts((b) => ({ ...b, [k]: (b[k] ?? 0) + 1 }));
              start(async () => {
                toggle(k);
                const r = await toggleReaction({ postId, kind: k });
                if (r.ok) setActive((s) => (r.active ? [...new Set([...s, k])] : s.filter((x) => x !== k)));
              });
            }}
            className={cn(
              "relative flex h-9 min-w-9 items-center justify-center gap-1 rounded-full px-2.5 text-[16px] transition-colors disabled:opacity-100",
              on ? "bg-accent/10 shadow-[inset_0_0_0_1px_rgba(226,65,43,0.55)]" : "shadow-[inset_0_0_0_1px_var(--hairline)]",
            )}
          >
            <motion.span key={bursts[k] ?? 0} initial={bursts[k] ? { scale: 0.4 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 700, damping: 14 }}>
              {REACTIONS[k].emoji}
            </motion.span>
            {mine && !!counts?.[k] && <span className="tabular text-footnote font-bold text-label2">{counts[k]}</span>}
            <AnimatePresence>
              {bursts[k] && (
                <span key={bursts[k]} className="pointer-events-none absolute left-1/2 top-1/2">
                  {BURST.map((p, i) => (
                    <motion.span
                      key={i}
                      className="absolute h-1.5 w-1.5 rounded-full bg-[#F0A58F]"
                      initial={{ x: -3, y: -3, opacity: 1, scale: 1 }}
                      animate={{ x: p.x - 3, y: p.y - 3, opacity: 0, scale: 0.3 }}
                      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ))}
                </span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
