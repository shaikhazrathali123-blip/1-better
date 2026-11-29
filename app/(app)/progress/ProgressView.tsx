"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { NumberRoll } from "@/components/ui/NumberRoll";
import { Curve } from "@/components/Curve";
import { Heatmap } from "@/components/Heatmap";
import { IdentityCard, type IdentityCardProps } from "@/components/IdentityCard";
import { BadgeGrid } from "@/components/BadgeGrid";
import { ShareButton } from "@/components/ShareButton";
import { formatMultiplier } from "@/lib/curve";
import { springLarge, listContainer, listItem } from "@/lib/motion";
import type { StreakSnapshot } from "@/lib/streaks";

export function ProgressView({
  userId,
  today,
  counts,
  maxPerDay,
  streak,
  badges,
  next,
  card,
}: {
  userId: string;
  today: string;
  counts: Record<string, number>;
  maxPerDay: number;
  streak: StreakSnapshot;
  badges: Array<{ kind: string; earnedAt: string }>;
  next: { name: string; at: number } | null;
  card: Omit<IdentityCardProps, "layoutId">;
}) {
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const stats = [
    { label: "Current streak", value: streak.current },
    { label: "Longest", value: streak.longest },
    { label: "Days shown up", value: streak.totalDays },
  ];

  return (
    <>
      <LargeTitle title="Growth" eyebrow={`${formatMultiplier(streak.totalDays)} on the curve`} />
      <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-gap px-margin pt-2">
        <motion.div variants={listItem} className="grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="card px-3 py-4">
              <NumberRoll value={s.value} className="display text-[34px] leading-none" />
              <div className="eyebrow mt-2 !text-[9px] !tracking-[0.18em]">{s.label}</div>
            </div>
          ))}
        </motion.div>

        <motion.section variants={listItem} className="card p-4">
          <Kicker n="01" label="The 1% curve" />
          <Curve days={streak.totalDays} />
          <p className="mt-3 text-footnote text-label2">Scrub the chart. Small days compound.</p>
        </motion.section>

        <motion.section variants={listItem} className="card p-4">
          <Kicker n="02" label="Last 12 weeks" />
          <Heatmap counts={counts} today={today} max={maxPerDay} />
        </motion.section>

        <motion.section variants={listItem} className="pt-4">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <Kicker n="03" label="Identity card" />
              <p className="text-footnote text-label2">{next ? `${next.name} at ${next.at} days` : "Max level. Legendary."}</p>
            </div>
            <ShareButton url={`/api/og/share/${userId}`} filename="37x.png" label="Share" text={`Day ${card.day} of 37x.`} />
          </div>
          <div className="mx-auto w-[78%]">
            {!expanded && <IdentityCard {...card} layoutId="identity-card" onClick={() => setExpanded(true)} />}
            {expanded && <div className="aspect-[5/7] w-full" />}
          </div>
          <p className="mt-3 text-center text-footnote text-label2">Tilt your phone or move your finger over it.</p>
        </motion.section>

        <motion.section variants={listItem} className="pt-6">
          <Kicker n="04" label="Badges" />
          <BadgeGrid earned={badges} />
        </motion.section>
      </motion.div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {expanded && (
              <motion.div
                className="fixed inset-0 z-[65] flex items-center justify-center bg-black/70 px-8 backdrop-blur-xl"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setExpanded(false)}
              >
                <motion.div className="w-full max-w-[340px]" transition={springLarge} onClick={(e) => e.stopPropagation()}>
                  <IdentityCard {...card} layoutId="identity-card" />
                  <p className="mt-6 text-center text-subhead text-white/70">Tap outside to close</p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

function Kicker({ n, label }: { n: string; label: string }) {
  return (
    <div className="mb-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-label2">
      <span className="display text-[13px] tracking-normal text-accent">{n}</span>
      <span>{label}</span>
      <span className="h-px flex-1 bg-separator" />
    </div>
  );
}
