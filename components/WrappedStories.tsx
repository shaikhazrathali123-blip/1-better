"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { CountUp } from "./ui/NumberRoll";
import { Flame } from "./Flame";
import { ShareButton } from "./ShareButton";
import { springLarge } from "@/lib/motion";
import { addDays, prettyDate } from "@/lib/dates";
import type { WrappedStats } from "@/models/Wrapped";

const DURATION = 5000;

interface Card {
  /** Background: each chapter has its own palette (colour = meaning). */
  bg: string;
  chapter: string;
  render: () => React.ReactNode;
}

const Num = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`display tabular text-[112px] leading-[0.9] tracking-[-0.03em] ${className}`}>{children}</div>
);
const Caption = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-4 text-[11px] font-bold uppercase tracking-[0.28em] text-white/75">{children}</div>
);
const Rule = () => <div className="my-8 h-px w-16 bg-white/35" />;

/**
 * Weekly Wrapped as an editorial story: full-screen chapters, tap to
 * advance, progress bars on top, numbers count up.
 */
export function WrappedStories({
  stats: s,
  week,
  userId,
  name,
  preview,
}: {
  stats: WrappedStats;
  week: string;
  userId: string;
  name: string;
  preview: boolean;
}) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const range = `${prettyDate(week)} — ${prettyDate(addDays(week, 6))}`;
  const delta = s.streakEnd - s.streakStart;

  const cards: Card[] = [
    {
      bg: "radial-gradient(80% 50% at 50% 38%, rgba(226,65,43,0.35), transparent 70%), #0E0D0C",
      chapter: "Cover",
      render: () => (
        <>
          <div className="relative mb-12 flex h-[190px] w-[190px] items-center justify-center">
            {/* Hinomaru sun behind the flame */}
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...springLarge, delay: 0.1 }}
              className="absolute inset-0 rounded-full"
              style={{ background: "radial-gradient(circle at 40% 35%, #EE6A4A, #E2412B 45%, #B7282E)" }}
            />
            <div className="relative">
              <Flame size={84} tier="gold" />
            </div>
          </div>
          <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/60">Weekly Wrapped · {range}</div>
          <h1 className="display mt-4 text-[46px] leading-[1.02]">
            {name},
            <br />
            your week{preview ? " so far" : ""}.
          </h1>
        </>
      ),
    },
    {
      bg: "linear-gradient(165deg, #A8475C 0%, #D94A6A 45%, #F0A58F 100%)",
      chapter: "Showing up",
      render: () => (
        <>
          <Num>
            <CountUp value={s.daysShownUp} />
            <span className="text-white/45">/7</span>
          </Num>
          <Caption>Days you showed up</Caption>
          <div className="mt-6 flex gap-2.5" aria-hidden>
            {Array.from({ length: 7 }, (_, d) => (
              <motion.span
                key={d}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 22, delay: 0.3 + d * 0.06 }}
                className={`h-4 w-4 rounded-full ${d < s.daysShownUp ? "bg-white" : "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.5)]"}`}
              />
            ))}
          </div>
          <Rule />
          <div className="display text-[34px] leading-none">
            <CountUp value={s.habitsDone} />
          </div>
          <Caption>Votes cast for who you&apos;re becoming</Caption>
        </>
      ),
    },
    {
      bg: "linear-gradient(165deg, #3E5E2B 0%, #7FA650 50%, #2F8A7A 100%)",
      chapter: "Small wins",
      render: () => (
        <>
          <Num>
            <CountUp value={s.twoMinSaves} />
          </Num>
          <Caption>Two-minute saves</Caption>
          <p className="display mt-4 max-w-[280px] text-[20px] leading-snug text-white/85">Small still counts. Small is how big starts.</p>
          {s.bestHabit && (
            <>
              <Rule />
              <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-white/70">Best habit</div>
              <div className="display mt-2 text-[34px] leading-tight">{s.bestHabit}</div>
            </>
          )}
        </>
      ),
    },
    {
      bg: "radial-gradient(90% 55% at 70% 20%, rgba(232,176,75,0.28), transparent 70%), #0E0D0C",
      chapter: "The flame",
      render: () => (
        <>
          <Num className="text-grad-kin">
            <CountUp value={s.streakEnd} />
          </Num>
          <Caption>
            Day streak · {delta >= 0 ? `+${delta}` : delta} this week
          </Caption>
          <Rule />
          <div className="display text-[56px] leading-none text-[#A9C77E]">
            <CountUp value={s.curveEnd} decimals={2} suffix="×" />
          </div>
          <Caption>On the 1% curve · from {s.curveStart.toFixed(2)}×</Caption>
        </>
      ),
    },
    {
      bg: "linear-gradient(165deg, #1E3157 0%, #2E4A7D 50%, #7B5EA7 100%)",
      chapter: "Proof",
      render: () => (
        <>
          <Num>
            <CountUp value={s.proofs} />
          </Num>
          <Caption>Proofs taken. No filters.</Caption>
          <Rule />
          <div className="display text-[56px] leading-none">
            <CountUp value={s.reactions} />
          </div>
          <Caption>Reactions from your circle</Caption>
        </>
      ),
    },
    ...(s.together && (s.together.crewName || s.together.cheersSent || s.together.nudgesSent)
      ? [
          {
            bg: "linear-gradient(165deg, #6E2A1F 0%, #B7282E 45%, #E8B04B 100%)",
            chapter: "Together",
            render: () => {
              const t = s.together!;
              return (
                <>
                  {t.crewName ? (
                    <>
                      <Num>
                        <CountUp value={t.crewAllInDays} />
                        <span className="text-white/45">/7</span>
                      </Num>
                      <Caption>Days {t.crewName} was all in</Caption>
                      <p className="display mt-4 max-w-[280px] text-[20px] leading-snug text-white/85">
                        Your crew cast <CountUp value={t.crewVotes} /> votes alongside you.
                      </p>
                    </>
                  ) : (
                    <p className="display max-w-[300px] text-[30px] leading-tight">You lifted other people up this week.</p>
                  )}
                  <Rule />
                  <div className="display text-[56px] leading-none">
                    <CountUp value={t.cheersSent} />
                  </div>
                  <Caption>
                    Cheers you sent{t.nudgesSent ? ` · ${t.nudgesSent} nudges` : ""}
                  </Caption>
                </>
              );
            },
          } satisfies Card,
        ]
      : []),
    {
      bg: "radial-gradient(80% 50% at 50% 30%, rgba(226,65,43,0.28), transparent 70%), #0E0D0C",
      chapter: "The way",
      render: () => (
        <>
          <svg viewBox="0 0 120 120" className="mb-10 h-24 w-24" aria-hidden>
            <motion.circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="#E8B04B"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 0.9 }}
              transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1] }}
              style={{ rotate: -100, transformOrigin: "60px 60px" }}
            />
          </svg>
          <h2 className="display text-[38px] leading-[1.1]">{s.line}</h2>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.28em] text-white/55">
            {preview ? "Your full Wrapped arrives Sunday evening" : "One step a day"}
          </p>
        </>
      ),
    },
  ];

  const next = useCallback(() => setI((x) => (x < cards.length - 1 ? x + 1 : x)), [cards.length]);
  const prev = () => setI((x) => Math.max(0, x - 1));

  useEffect(() => {
    if (i === cards.length - 1) return;
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
  }, [i, next, cards.length]);

  if (!mounted) return null;
  const card = cards[i]!;

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[80] overflow-hidden bg-[#0E0D0C] text-[#FBF0E6]"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={springLarge}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={i}
          className="absolute inset-0"
          style={{ background: card.bg }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
        />
      </AnimatePresence>


      <div className="pt-safe relative mx-auto flex h-full max-w-app flex-col">
        {/* Progress bars */}
        <div className="flex gap-1 px-4 pt-3">
          {cards.map((_, j) => (
            <div key={j} className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/25">
              <motion.div
                key={j === i ? `active-${i}` : `bar-${j}`}
                className="h-full origin-left bg-white"
                initial={{ scaleX: j === i ? 0 : j < i ? 1 : 0 }}
                animate={{ scaleX: j <= i ? 1 : 0 }}
                transition={j === i ? { duration: j === cards.length - 1 ? 0.3 : DURATION / 1000, ease: "linear" } : { duration: 0 }}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between px-5 pt-4">
          <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] text-white/70">
            <span className="display text-[14px] tracking-normal text-white">{String(i + 1).padStart(2, "0")}</span>
            <span className="h-px w-6 bg-white/40" />
            <span>{card.chapter}</span>
          </div>
          <button aria-label="Close" onClick={() => router.push("/you")} className="relative z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/25 backdrop-blur">
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Tap zones */}
        <div className="relative flex flex-1">
          <button aria-label="Previous" className="absolute inset-y-0 left-0 z-10 w-1/3" onClick={prev} />
          <button aria-label="Next" className="absolute inset-y-0 right-0 z-10 w-2/3" onClick={next} />
          <AnimatePresence mode="wait">
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={springLarge}
              className="pointer-events-none flex flex-1 flex-col justify-center px-8 pb-28"
            >
              {card.render()}
            </motion.div>
          </AnimatePresence>
          {i === cards.length - 1 && !preview && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springLarge, delay: 0.4 }}
              className="absolute inset-x-8 z-20"
              style={{ bottom: "calc(32px + env(safe-area-inset-bottom))" }}
            >
              <ShareButton url={`/api/og/wrapped/${userId}/${week}`} filename={`wrapped-${week}.png`} label="Share my week" />
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}
