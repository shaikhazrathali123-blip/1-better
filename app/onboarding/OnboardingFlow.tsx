"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Check, ChevronLeft, Plus } from "lucide-react";
import { Flame } from "@/components/Flame";
import { HabitIcon } from "@/components/HabitIcon";
import { IdentityCard } from "@/components/IdentityCard";
import { InstallContent } from "@/components/InstallSheet";
import { PillButton } from "@/components/ui/PillButton";
import { Pressable } from "@/components/ui/Pressable";
import { Sheet } from "@/components/ui/Sheet";
import { Toggle } from "@/components/ui/GroupedList";
import { TimeWheel } from "@/components/TimeWheel";
import { useToast } from "@/components/ui/Toast";
import { Field, HabitForm, emptyDraft, inputCls, type HabitDraft } from "@/components/HabitSheets";
import { completeOnboarding, finishOnboarding } from "@/actions/habits";
import { IDENTITIES, archetypeFor } from "@/lib/identity";
import { PRESETS, TRACKS, type Track } from "@/lib/presets";
import { springLarge, listContainer, listItem } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/lib/features";

type Step =
  | { kind: "welcome" }
  | { kind: "identity" }
  | { kind: "habits" }
  | { kind: "stack"; index: number }
  | { kind: "reminders" }
  | { kind: "reveal" }
  | { kind: "install" };

interface Chosen extends HabitDraft {
  key: string;
}

export function OnboardingFlow({ name }: { name: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [stepIndex, setStepIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [identityKey, setIdentityKey] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [customOpen, setCustomOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState<HabitDraft>(emptyDraft);
  const [openReminder, setOpenReminder] = useState<string | null>(null);

  const steps: Step[] = useMemo(
    () => [
      { kind: "welcome" },
      { kind: "identity" },
      { kind: "habits" },
      ...chosen.map((_, index) => ({ kind: "stack" as const, index })),
      // MVP: reminders need cron jobs (lib/features.ts)
      ...(FEATURES.CRON_JOBS ? [{ kind: "reminders" as const }] : []),
      { kind: "reveal" },
      { kind: "install" },
    ],
    [chosen],
  );
  const step = steps[Math.min(stepIndex, steps.length - 1)]!;
  const statement =
    identityKey === "custom"
      ? custom.trim()
        ? /^i['’]?m someone who/i.test(custom.trim())
          ? custom.trim()
          : `I'm someone who ${custom.trim()}`
        : ""
      : (IDENTITIES.find((i) => i.key === identityKey)?.statement ?? "");

  const go = (delta: number) => {
    window.scrollTo({ top: 0 });
    setDir(delta);
    setStepIndex((i) => Math.max(0, Math.min(steps.length - 1, i + delta)));
  };

  const togglePreset = (key: string) => {
    setChosen((c) => {
      if (c.some((h) => h.key === key)) return c.filter((h) => h.key !== key);
      if (c.length >= 5) {
        toast("Five is plenty. Start small, win often.");
        return c;
      }
      const p = PRESETS.find((x) => x.key === key)!;
      return [...c, { key, title: p.title, track: p.track, icon: p.icon, stackAnchor: p.stackAnchor, twoMinVersion: p.twoMinVersion, reminderTime: null }];
    });
  };

  const update = (i: number, patch: Partial<Chosen>) => setChosen((c) => c.map((h, j) => (j === i ? { ...h, ...patch } : h)));

  const submit = () =>
    start(async () => {
      const res = await completeOnboarding({
        identity: statement,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        habits: chosen.map(({ key: _key, ...h }) => ({ ...h, stackAnchor: h.stackAnchor.trim(), twoMinVersion: h.twoMinVersion.trim() })),
      });
      if (!res.ok) return toast(res.error);
      go(1);
    });

  const canNext =
    step.kind === "identity" ? statement.length >= 3 : step.kind === "habits" ? chosen.length >= 3 && chosen.length <= 5 : true;

  const cta: Record<Step["kind"], string> = {
    welcome: "Begin",
    identity: "This is me",
    habits: chosen.length < 3 ? `Pick ${3 - chosen.length} more` : "Continue",
    stack: "Next",
    reminders: "Reveal my card",
    reveal: "Continue",
    install: "Let's go",
  };

  // The step right before "reveal" saves onboarding (reminders, or the last stack step when reminders are off).
  const isSubmitStep = steps[stepIndex + 1]?.kind === "reveal";

  const onCta = () => {
    if (isSubmitStep) return submit();
    if (step.kind === "install")
      return start(async () => {
        const r = await finishOnboarding();
        if (!r.ok) return toast(r.error);
        router.replace("/today");
      });
    go(1);
  };

  const progress = (stepIndex + 1) / steps.length;

  return (
    <div className="pt-safe relative mx-auto flex min-h-dvh max-w-app flex-col overflow-hidden">
      {/* Top: back + progress (persistent shared element) */}
      <div className="flex h-12 items-center gap-3 px-margin">
        <Pressable
          onClick={() => go(-1)}
          disabled={stepIndex === 0 || step.kind === "reveal" || step.kind === "install"}
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full disabled:invisible"
          aria-label="Back"
        >
          <ChevronLeft className="h-7 w-7" strokeWidth={2} />
        </Pressable>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-fill">
          <motion.div className="h-full origin-left rounded-full bg-grad-brand" animate={{ scaleX: progress }} transition={springLarge} />
        </div>
        <div className="w-8" />
      </div>

      <LayoutGroup>
        <div className="relative flex-1">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.section
              key={`${step.kind}-${"index" in step ? step.index : ""}`}
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: d > 0 ? -60 : 60, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={springLarge}
              className="px-margin pb-40 pt-6"
            >
              {step.kind === "welcome" && (
                <div className="flex flex-col items-center pt-10 text-center">
                  <motion.div layoutId="ob-flame">
                    <Flame size={130} />
                  </motion.div>
                  <h1 className="mt-10 display text-large-title">Hi {name}.</h1>
                  <p className="mt-3 text-title3 text-label2">1% better a day is 37× better in a year.</p>
                  <p className="mt-6 max-w-[300px] text-subhead text-label2">
                    Every habit you do is a vote for who you&apos;re becoming. Let&apos;s set up yours. It takes a minute.
                  </p>
                </div>
              )}

              {step.kind === "identity" && (
                <>
                  <h1 className="display text-large-title">Who are you becoming?</h1>
                  <p className="mt-2 text-body text-label2">Habits stick when they&apos;re about identity, not outcomes.</p>
                  <motion.div variants={listContainer} initial="hidden" animate="show" className="mt-8 space-y-3">
                    {IDENTITIES.map((i) => (
                      <motion.div key={i.key} variants={listItem}>
                        <Pressable
                          onClick={() => setIdentityKey(i.key)}
                          className={cn("card flex w-full items-center gap-3 p-4 text-left transition-shadow", identityKey === i.key && "ring-2 ring-accent")}
                        >
                          <span className="flex-1 text-body font-bold">{i.statement}</span>
                          <SelectDot on={identityKey === i.key} />
                        </Pressable>
                      </motion.div>
                    ))}
                    <motion.div variants={listItem}>
                      <div className={cn("card p-4", identityKey === "custom" && "ring-2 ring-accent")}>
                        <div className="mb-2 text-footnote font-bold uppercase text-label2">Write your own</div>
                        <input
                          className={inputCls}
                          placeholder="I'm someone who…"
                          value={custom}
                          maxLength={100}
                          onFocus={() => setIdentityKey("custom")}
                          onChange={(e) => {
                            setIdentityKey("custom");
                            setCustom(e.target.value);
                          }}
                        />
                      </div>
                    </motion.div>
                  </motion.div>
                </>
              )}

              {step.kind === "habits" && (
                <>
                  <h1 className="display text-large-title">Pick 3 to 5 habits</h1>
                  <p className="mt-2 text-body text-label2">Small and doable beats big and heroic.</p>
                  {(["glow", "vital"] as Track[]).map((t) => (
                    <div key={t} className="mt-8">
                      <div className="mb-3 flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: TRACKS[t].gradient }} />
                        <span className="text-footnote font-bold uppercase tracking-[0.06em] text-label2">
                          {TRACKS[t].name} · {t === "glow" ? "how you look" : "how you feel"}
                        </span>
                      </div>
                      <motion.div variants={listContainer} initial="hidden" animate="show" className="grid grid-cols-2 gap-3">
                        {PRESETS.filter((p) => p.track === t).map((p) => {
                          const on = chosen.some((c) => c.key === p.key);
                          return (
                            <motion.div key={p.key} variants={listItem}>
                              <Pressable
                                onClick={() => togglePreset(p.key)}
                                aria-pressed={on}
                                className={cn("card relative flex h-[104px] w-full flex-col justify-between p-3.5 text-left", on && "ring-2")}
                                style={on ? { boxShadow: `0 0 0 2px ${TRACKS[t].from}` } : undefined}
                              >
                                <HabitIcon icon={p.icon} track={p.track} size={36} />
                                <span className="text-subhead font-bold leading-tight">{p.title}</span>
                                <span className="absolute right-3 top-3">
                                  <SelectDot on={on} color={TRACKS[t].from} />
                                </span>
                              </Pressable>
                            </motion.div>
                          );
                        })}
                      </motion.div>
                    </div>
                  ))}
                  {chosen
                    .filter((c) => c.key.startsWith("custom-"))
                    .map((c) => (
                      <div key={c.key} className="card mt-3 flex items-center gap-3 p-3.5">
                        <HabitIcon icon={c.icon} track={c.track} size={36} />
                        <span className="flex-1 text-subhead font-bold">{c.title}</span>
                        <button className="text-footnote font-bold text-label2" onClick={() => setChosen((x) => x.filter((h) => h.key !== c.key))}>
                          Remove
                        </button>
                      </div>
                    ))}
                  <Pressable
                    onClick={() => {
                      if (chosen.length >= 5) return toast("Five is plenty. Start small, win often.");
                      setCustomDraft(emptyDraft);
                      setCustomOpen(true);
                    }}
                    className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-card border border-dashed border-separator text-subhead font-bold text-label2"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} /> Create your own
                  </Pressable>
                </>
              )}

              {step.kind === "stack" && chosen[step.index] && (
                <StackStep habit={chosen[step.index]!} onChange={(p) => update(step.index, p)} n={step.index + 1} total={chosen.length} />
              )}

              {step.kind === "reminders" && (
                <>
                  <h1 className="display text-large-title">Want reminders?</h1>
                  <p className="mt-2 text-body text-label2">Optional. A nudge at the right moment makes it obvious.</p>
                  <div className="mt-8 space-y-3">
                    {chosen.map((h, i) => (
                      <div key={h.key} className="card overflow-hidden">
                        <div className="flex items-center gap-3 p-4">
                          <HabitIcon icon={h.icon} track={h.track} size={36} />
                          <button className="flex-1 text-left" onClick={() => h.reminderTime && setOpenReminder(openReminder === h.key ? null : h.key)}>
                            <div className="text-body font-bold">{h.title}</div>
                            <div className="tabular text-subhead text-label2">{h.reminderTime ? `Every day at ${h.reminderTime}` : "No reminder"}</div>
                          </button>
                          <Toggle
                            label={`Reminder for ${h.title}`}
                            checked={!!h.reminderTime}
                            onChange={(on) => {
                              update(i, { reminderTime: on ? "08:00" : null });
                              setOpenReminder(on ? h.key : null);
                            }}
                          />
                        </div>
                        <AnimatePresence initial={false}>
                          {openReminder === h.key && h.reminderTime && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={springLarge} className="px-4 pb-4">
                              <TimeWheel value={h.reminderTime} onChange={(v) => update(i, { reminderTime: v })} />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {step.kind === "reveal" && (
                <div className="flex flex-col items-center pt-2 text-center">
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow">
                    Your identity card
                  </motion.p>
                  <motion.div
                    className="mt-6 w-[250px]"
                    initial={{ rotateY: 180, scale: 0.8, opacity: 0 }}
                    animate={{ rotateY: 0, scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 120, damping: 16, delay: 0.15 }}
                    style={{ transformPerspective: 1000 }}
                  >
                    <IdentityCard archetype={archetypeFor(statement)} levelName="Seed" level={0} day={1} streak={0} name={name} statement={statement} />
                  </motion.div>
                  <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springLarge, delay: 0.6 }} className="display mt-8 text-title1">
                    {archetypeFor(statement)} · Day 1
                  </motion.h1>
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-2 text-body text-label2">
                    It levels up at 7, 30, 60, 100 and 365 days.
                  </motion.p>
                </div>
              )}

              {step.kind === "install" && (
                <>
                  <h1 className="display text-large-title">Keep it close</h1>
                  <p className="mt-2 mb-8 text-body text-label2">Put the flame on your Home Screen, and let us nudge you at the right time.</p>
                  <InstallContent />
                </>
              )}
            </motion.section>
          </AnimatePresence>
        </div>

        {/* Primary action: one per screen, fixed at the bottom; its label cross-fades */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto max-w-app bg-gradient-to-t from-bg via-bg to-transparent px-margin pb-[calc(20px+env(safe-area-inset-bottom))] pt-10">
          <div className="pointer-events-auto">
            <PillButton block loading={pending} disabled={!canNext} onClick={onCta}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={isSubmitStep ? "submit" : cta[step.kind]} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={springLarge}>
                  {isSubmitStep ? "Reveal my card" : cta[step.kind]}
                </motion.span>
              </AnimatePresence>
            </PillButton>
          </div>
        </div>
      </LayoutGroup>

      <Sheet open={customOpen} onOpenChange={setCustomOpen} title="Create your own">
        <HabitForm draft={customDraft} onChange={setCustomDraft} showReminder={false} />
        <PillButton
          block
          disabled={!customDraft.title.trim()}
          onClick={() => {
            setChosen((c) => [...c, { ...customDraft, title: customDraft.title.trim(), key: `custom-${Date.now()}` }]);
            setCustomOpen(false);
          }}
        >
          Add habit
        </PillButton>
      </Sheet>
    </div>
  );
}

function SelectDot({ on, color = "#E2412B" }: { on: boolean; color?: string }) {
  return (
    <span
      className="flex h-6 w-6 items-center justify-center rounded-full transition-colors"
      style={{ background: on ? color : "transparent", boxShadow: on ? "none" : "inset 0 0 0 1.5px var(--label3)" }}
    >
      <AnimatePresence>
        {on && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 600, damping: 22 }}>
            <Check className="h-4 w-4 text-white" strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function StackStep({ habit, onChange, n, total }: { habit: Chosen; onChange: (p: Partial<Chosen>) => void; n: number; total: number }) {
  return (
    <>
      <div className="eyebrow">
        Habit {n} of {total}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <HabitIcon icon={habit.icon} track={habit.track} size={48} />
        <h1 className="display text-title1">{habit.title}</h1>
      </div>
      <p className="mt-6 text-title3 font-bold leading-snug">
        After I <span className="text-accent">{habit.stackAnchor || "…"}</span>, I will {habit.title.toLowerCase()}.
      </p>
      <div className="mt-8">
        <Field label="Stack it on something you already do">
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-body text-label2">After I</span>
            <input className={inputCls} value={habit.stackAnchor} maxLength={80} onChange={(e) => onChange({ stackAnchor: e.target.value })} />
          </div>
        </Field>
        <Field label="Your 2-minute version" hint="The version so small you can't say no. It still counts.">
          <input className={inputCls} value={habit.twoMinVersion} maxLength={80} onChange={(e) => onChange({ twoMinVersion: e.target.value })} />
        </Field>
      </div>
    </>
  );
}
