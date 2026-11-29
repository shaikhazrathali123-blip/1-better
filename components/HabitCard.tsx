"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from "framer-motion";
import { Flame as FlameIcon } from "lucide-react";
import { Avatar } from "./Avatar";
import { HabitIcon } from "./HabitIcon";
import { TRACKS } from "@/lib/presets";
import { spring, springLarge, springSnappy } from "@/lib/motion";
import { cn, vibrate } from "@/lib/utils";
import type { HabitView } from "@/lib/types";

const HOLD_MS = 1000;
const MOVE_CANCEL_PX = 10;

/**
 * Press-and-hold 1s to complete.
 * - the track gradient fills left → right (scaleX, transform only)
 * - the card scales down slightly while held, springs back on release
 * - on completion: check mark draws itself, vibrate(10), glow pulse
 * - releasing early springs the fill back to empty
 */
export function HabitCard({
  habit,
  done,
  onComplete,
  index = 0,
}: {
  habit: HabitView;
  done: { isTwoMin: boolean } | null;
  onComplete: (isTwoMin: boolean) => void;
  index?: number;
}) {
  const reduce = useReducedMotion();
  const track = TRACKS[habit.track];
  const progress = useMotionValue(done ? 1 : 0);
  const fillOpacity = useTransform(progress, [0, 0.02, 1], [0, 0.9, 1]);
  const [holding, setHolding] = useState(false);
  const [pulse, setPulse] = useState(0);
  const ctrl = useRef<AnimationPlaybackControls | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const completed = useRef(!!done);

  // Keep the fill in sync with server/optimistic state (e.g. after Undo).
  useEffect(() => {
    completed.current = !!done;
    ctrl.current?.stop();
    animate(progress, done ? 1 : 0, done ? { duration: 0.2 } : springLarge);
  }, [done, progress]);

  const finish = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    setHolding(false);
    vibrate(10);
    setPulse((p) => p + 1);
    onComplete(false);
  }, [onComplete]);

  const begin = useCallback(
    (x: number, y: number) => {
      if (completed.current) return;
      start.current = { x, y };
      setHolding(true);
      ctrl.current?.stop();
      const remaining = (1 - progress.get()) * HOLD_MS;
      ctrl.current = animate(progress, 1, { duration: remaining / 1000, ease: "linear", onComplete: finish });
    },
    [finish, progress],
  );

  const cancel = useCallback(() => {
    start.current = null;
    if (completed.current) return;
    setHolding(false);
    ctrl.current?.stop();
    animate(progress, 0, spring);
  }, [progress]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      /* capture is a nicety; the hold works without it */
    }
    begin(e.clientX, e.clientY);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > MOVE_CANCEL_PX) cancel();
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      begin(0, 0);
    }
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") cancel();
  };

  const isDone = !!done;
  const subline = isDone
    ? done.isTwoMin
      ? `2-minute version · ${habit.twoMinVersion || "still counts"}`
      : "Done. Vote cast."
    : habit.stackAnchor
      ? `After I ${habit.stackAnchor}`
      : "Hold to complete";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, delay: index * 0.03 }}
      className="relative"
    >
      {/* Glow pulse behind the card on completion */}
      <motion.div
        key={pulse}
        aria-hidden
        className="pointer-events-none absolute -inset-2 rounded-[28px] blur-xl"
        style={{ background: track.gradient }}
        initial={{ opacity: 0 }}
        animate={pulse ? { opacity: [0, 0.55, 0], scale: [0.96, 1.04, 1] } : { opacity: 0 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />

      <motion.div
        role="button"
        tabIndex={0}
        aria-pressed={isDone}
        aria-label={isDone ? `${habit.title}, done` : `Hold to complete ${habit.title}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={(e) => e.pointerType === "mouse" && cancel()}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onContextMenu={(e) => e.preventDefault()}
        animate={{ scale: holding && !reduce ? 0.965 : 1 }}
        transition={holding ? { type: "spring", stiffness: 300, damping: 26 } : springSnappy}
        className={cn(
          "card relative flex min-h-[88px] cursor-pointer select-none items-center gap-3 overflow-hidden py-4 pl-3.5 pr-4 outline-none",
          "[-webkit-touch-callout:none] [touch-action:pan-y]",
        )}
      >
        {/* The fill */}
        <motion.div
          aria-hidden
          className="absolute inset-0 origin-left"
          style={{ scaleX: progress, opacity: fillOpacity, background: track.gradient }}
        />
        {/* Subtle top highlight on the fill for depth */}
        {isDone && <div aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent" />}

        <span className={cn("display tabular relative w-5 shrink-0 text-[13px]", isDone ? "text-white/70" : "text-label3")}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="relative">
          <HabitIcon icon={habit.icon} track={habit.track} plain={isDone} size={42} />
        </div>

        <div className={cn("relative min-w-0 flex-1 transition-colors duration-300", isDone && "text-white")}>
          <div className="display line-clamp-2 text-[19px] leading-[1.15]">{habit.title}</div>
          <div className={cn("mt-0.5 truncate text-[13px]", isDone ? "text-white/80" : "text-label2")}>{subline}</div>
          {(habit.partner || habit.challenge) && (
            <div className={cn("mt-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em]", isDone ? "text-white/75" : "text-label3")}>
              {habit.partner && (
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="relative">
                    <Avatar name={habit.partner.name} picture={habit.partner.picture} size={16} />
                    {habit.partner.doneToday && <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-matcha ring-1 ring-surface" />}
                  </span>
                  <span className="truncate">
                    {habit.partner.name} {habit.partner.doneToday ? "✓ done" : "· not yet"}
                  </span>
                </span>
              )}
              {habit.challenge && (
                <span className="shrink-0">
                  Day {habit.challenge.day}/{habit.challenge.days}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="relative flex shrink-0 items-center gap-2">
          {isDone ? (
            <CheckMark />
          ) : (
            <>
              {habit.streak > 0 && (
                <span className="tabular flex items-center gap-0.5 text-footnote font-bold text-label2">
                  <FlameIcon className="h-3.5 w-3.5" strokeWidth={2.25} />
                  {habit.streak}
                </span>
              )}
              {habit.twoMinVersion && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  transition={springSnappy}
                  onPointerDown={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (completed.current) return;
                    completed.current = true;
                    vibrate(10);
                    setPulse((p) => p + 1);
                    animate(progress, 1, { duration: 0.35, ease: [0.16, 1, 0.3, 1] });
                    onComplete(true);
                  }}
                  aria-label={`Do the 2-minute version: ${habit.twoMinVersion}`}
                  className="display flex h-9 w-9 items-center justify-center rounded-full text-[15px] text-label2 shadow-[inset_0_0_0_1px_var(--hairline)]"
                >
                  2′
                </motion.button>
              )}
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/** A check mark that draws itself. */
function CheckMark() {
  return (
    <motion.span
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={springSnappy}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-white/25"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="white"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.35, ease: [0.65, 0, 0.35, 1], delay: 0.05 }}
        />
      </svg>
    </motion.span>
  );
}
