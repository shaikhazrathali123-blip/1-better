"use client";

import { useCallback, useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Plus } from "lucide-react";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { NumberRoll } from "@/components/ui/NumberRoll";
import { useToast } from "@/components/ui/Toast";
import { Flame, flameScale, flameTier } from "@/components/Flame";
import { ProgressRing } from "@/components/ProgressRing";
import { HabitCard } from "@/components/HabitCard";
import { MilestoneOverlay, type Milestone } from "@/components/MilestoneOverlay";
import { ProofCamera } from "@/components/ProofCamera";
import { AddHabitSheet } from "@/components/HabitSheets";
import { Pressable } from "@/components/ui/Pressable";
import { checkIn, undoCheckIn } from "@/actions/checkins";
import { formatMultiplier } from "@/lib/curve";
import { voteMessage } from "@/lib/identity";
import { springLarge, springSoft } from "@/lib/motion";
import { playTick } from "@/lib/sound";
import type { CheckinView, HabitView } from "@/lib/types";
import type { StreakSnapshot } from "@/lib/streaks";

interface Props {
  eyebrow: string;
  habits: HabitView[];
  checkins: CheckinView[];
  streak: StreakSnapshot;
  proof: { expiresAt: string } | null;
  openProof: boolean;
  identity: { statement: string; archetype: string; level: number; levelName: string; name: string };
  soundOn: boolean;
}

type Optimistic = { type: "add"; habitId: string; isTwoMin: boolean } | { type: "remove"; habitId: string };

export function TodayView({ eyebrow, habits, checkins, streak, proof, openProof, identity, soundOn }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [, startTransition] = useTransition();
  const [flare, setFlare] = useState(0);
  const [milestone, setMilestone] = useState<Milestone | null>(null);
  const [proofOpen, setProofOpen] = useState(openProof && !!proof);
  const [addOpen, setAddOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [optimistic, applyOptimistic] = useOptimistic(
    checkins,
    (state: CheckinView[], action: Optimistic): CheckinView[] =>
      action.type === "add"
        ? state.some((c) => c.habitId === action.habitId)
          ? state
          : [...state, { id: "pending", habitId: action.habitId, isTwoMin: action.isTwoMin, photoUrl: null, createdAt: new Date().toISOString() }]
        : state.filter((c) => c.habitId !== action.habitId),
  );

  const doneMap = useMemo(() => new Map(optimistic.map((c) => [c.habitId, c])), [optimistic]);
  const doneCount = habits.filter((h) => doneMap.has(h.id)).length;
  const allDone = habits.length > 0 && doneCount === habits.length;
  const ratio = habits.length ? doneCount / habits.length : 0;

  // Optimistic streak: the first vote of the day adds a day (or restarts at 1).
  const serverHasToday = checkins.length > 0;
  const displayStreak = !serverHasToday && doneCount > 0 ? (streak.missesInRow >= 2 ? 1 : streak.current + 1) : streak.current;
  const displayTotal = !serverHasToday && doneCount > 0 ? streak.totalDays + 1 : streak.totalDays;
  const state = doneCount > 0 ? "alive" : streak.state;
  const tier = flameTier(displayStreak, state);

  const statusLine = allDone
    ? "Every vote cast. Rest easy."
    : state === "embers"
      ? "One miss is human. Come back today 🫂"
      : doneCount === 0
        ? habits[0]?.twoMinVersion
          ? "Just 2 minutes counts."
          : "Hold a card to cast today's vote."
        : `${doneCount} of ${habits.length} done`;

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(t);
  }, [message]);

  const complete = useCallback(
    (habitId: string, isTwoMin: boolean) => {
      setFlare((f) => f + 1);
      if (soundOn) playTick();
      startTransition(async () => {
        applyOptimistic({ type: "add", habitId, isTwoMin });
        let res;
        try {
          res = await checkIn({ habitId, isTwoMin });
        } catch {
          toast("You're offline. Try again in a moment.");
          return;
        }
        if (!res.ok) {
          toast(res.error);
          return;
        }
        const id = res.checkinId;
        setMessage(res.comeback ? "Welcome back. Pick up where you left off." : voteMessage(identity.statement));
        toast({
          message: isTwoMin ? "Just 2 minutes counts. Vote cast." : "Vote cast.",
          duration: 5000,
          action: {
            label: "Undo",
            onClick: () =>
              startTransition(async () => {
                applyOptimistic({ type: "remove", habitId });
                const u = await undoCheckIn({ checkinId: id });
                if (!u.ok) toast(u.error ?? "Couldn't undo.");
                router.refresh();
              }),
          },
        });
        if (res.milestone || res.levelUp) {
          const card = {
            archetype: identity.archetype,
            levelName: res.levelUp?.name ?? identity.levelName,
            level: res.levelUp?.level ?? identity.level,
            day: res.totalDays,
            streak: res.streak,
            name: identity.name,
            statement: identity.statement,
          };
          setTimeout(
            () =>
              setMilestone(
                res.milestone
                  ? {
                      days: res.milestone,
                      title: `${res.milestone}-day streak`,
                      subtitle: res.milestone === 7 ? "A week of votes. It's becoming who you are." : res.milestone === 30 ? "Thirty days. Your flame turned gold." : "One hundred days. Legendary.",
                      card,
                    }
                  : { days: null, title: `You're a ${res.levelUp!.name} now`, subtitle: "Your identity card levelled up.", card },
              ),
            700,
          );
        }
      });
    },
    [applyOptimistic, identity, router, soundOn, toast],
  );

  return (
    <>
      <LargeTitle title="Today" eyebrow={eyebrow} />

      {/* Hero: the flame inside an ensō dial */}
      <section className="relative px-margin pt-1">
        <div className="relative mx-auto w-fit">
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-10 rounded-full blur-3xl"
            animate={{ opacity: allDone ? 0.45 : 0.2, background: allDone ? "#E8B04B" : "#E2412B" }}
            transition={springSoft}
          />
          <ProgressRing value={ratio} size={272} stroke={4} complete={allDone}>
            <motion.div animate={{ scale: flameScale(displayStreak) }} transition={springSoft} className="-mt-2">
              <Flame size={118} tier={tier} flare={flare} golden={allDone} />
            </motion.div>
          </ProgressRing>
          {/* Watch-style complication */}
          <span className="tabular absolute bottom-7 left-1/2 -translate-x-1/2 text-[10px] font-bold uppercase tracking-[0.3em] text-label2">
            {doneCount}/{habits.length}
          </span>
        </div>

        {/* Editorial, asymmetric stat row */}
        <div className="mt-3 flex items-end justify-between">
          <div>
            <div className="eyebrow">Streak</div>
            <NumberRoll value={displayStreak} className="display -ml-1 mt-1 text-[92px] leading-none" />
          </div>
          <div className="pb-2 text-right">
            <div className="eyebrow">days in a row</div>
            <div className="display tabular mt-3 text-title2 text-matcha">{formatMultiplier(displayTotal)}</div>
            <div className="eyebrow mt-0.5">on the curve</div>
          </div>
        </div>
        <div className="mt-4 h-px bg-separator" />
        <div className="mt-4 min-h-[24px]">
          <AnimatePresence mode="wait">
            <motion.p
              key={message ?? statusLine}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={springLarge}
              className="display text-[19px] leading-snug text-label"
            >
              {message ?? statusLine}
            </motion.p>
          </AnimatePresence>
        </div>
      </section>

      {/* Daily Proof prompt */}
      <AnimatePresence>
        {proof && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={springLarge} className="px-margin pt-6">
            <Pressable onClick={() => setProofOpen(true)} className="relative flex w-full items-center gap-4 overflow-hidden rounded-card bg-grad-glow p-4 text-left text-white">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20">
                <Camera className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="relative flex-1">
                <span className="display block text-title3">Prove it.</span>
                <span className="block text-subhead text-white/80">One honest photo, in the next two minutes.</span>
              </span>
            </Pressable>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Habits */}
      <section className="px-margin pt-9">
        <div className="mb-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-label2">
          <span className="display text-[13px] tracking-normal text-accent">01</span>
          <span>Your votes</span>
          <span className="h-px flex-1 bg-separator" />
          <span className="text-label3">Hold to cast</span>
        </div>
        <div className="flex flex-col gap-3">
          {habits.map((h, i) => {
            const c = doneMap.get(h.id);
            return (
              <HabitCard
                key={h.id}
                index={i}
                habit={h}
                done={c ? { isTwoMin: c.isTwoMin } : null}
                onComplete={(two) => complete(h.id, two)}
              />
            );
          })}
          <Pressable
            onClick={() => setAddOpen(true)}
            className="mt-1 flex h-14 items-center justify-center gap-2 rounded-card text-[11px] font-bold uppercase tracking-[0.24em] text-label2 shadow-[inset_0_0_0_1px_var(--hairline)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Add a habit
          </Pressable>
        </div>
      </section>

      <MilestoneOverlay milestone={milestone} onClose={() => setMilestone(null)} sound={soundOn} />
      {proof && (
        <ProofCamera
          open={proofOpen}
          onOpenChange={setProofOpen}
          expiresAt={proof.expiresAt}
          habits={habits}
          onDone={() => {
            setFlare((f) => f + 1);
            router.refresh();
          }}
        />
      )}
      <AddHabitSheet open={addOpen} onOpenChange={setAddOpen} />
    </>
  );
}
