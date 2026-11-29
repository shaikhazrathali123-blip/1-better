"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sheet } from "./ui/Sheet";
import { PillButton } from "./ui/PillButton";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Toggle } from "./ui/GroupedList";
import { useToast } from "./ui/Toast";
import { HabitIcon } from "./HabitIcon";
import { TimeWheel } from "./TimeWheel";
import { archiveHabit, copyHabit, createHabit, updateHabit } from "@/actions/habits";
import { HABIT_ICONS, type HabitIconName, type Track } from "@/lib/presets";
import { cn } from "@/lib/utils";
import type { FeedPost, HabitView } from "@/lib/types";
import { FEATURES } from "@/lib/features";

export interface HabitDraft {
  title: string;
  track: Track;
  icon: HabitIconName;
  stackAnchor: string;
  twoMinVersion: string;
  reminderTime: string | null;
}

export const emptyDraft: HabitDraft = { title: "", track: "glow", icon: "Sparkles", stackAnchor: "", twoMinVersion: "", reminderTime: null };

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="mb-7 block">
      <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.26em] text-label2">{label}</span>
      {children}
      {hint && <span className="mt-2 block text-[12px] leading-relaxed text-label3">{hint}</span>}
    </label>
  );
}

/** Underline field: hairline at rest, vermilion when focused. */
export const inputCls =
  "h-12 w-full rounded-none border-0 bg-transparent px-0 text-[17px] outline-none shadow-[inset_0_-1px_0_var(--hairline)] transition-shadow duration-300 placeholder:text-label3 focus:shadow-[inset_0_-2px_0_rgb(var(--accent))] focus-visible:outline-none";

/** Shared habit form: title, track, icon, stack, 2-minute version, reminder. */
export function HabitForm({ draft, onChange, showReminder = true }: { draft: HabitDraft; onChange: (d: HabitDraft) => void; showReminder?: boolean }) {
  const set = <K extends keyof HabitDraft>(k: K, v: HabitDraft[K]) => onChange({ ...draft, [k]: v });
  return (
    <div>
      <Field label="Habit">
        <input className={inputCls} value={draft.title} maxLength={60} placeholder="e.g. Stretch for 10 minutes" onChange={(e) => set("title", e.target.value)} />
      </Field>
      <Field label="Track">
        <SegmentedControl
          value={draft.track}
          onChange={(v) => set("track", v)}
          options={[
            { value: "glow", label: "Glow · looks" },
            { value: "vital", label: "Vital · health" },
          ]}
        />
      </Field>
      <Field label="Icon">
        <div className="grid grid-cols-6 gap-2">
          {HABIT_ICONS.map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => set("icon", i)}
              aria-label={i}
              aria-pressed={draft.icon === i}
              className={cn("flex items-center justify-center rounded-full p-1 transition-transform active:scale-90", draft.icon === i && "ring-1 ring-label ring-offset-2 ring-offset-transparent")}
            >
              <HabitIcon icon={i} track={draft.track} size={40} />
            </button>
          ))}
        </div>
      </Field>
      <Field label="Habit stack" hint={`After I ${draft.stackAnchor || "…"}, I will ${draft.title || "…"}.`}>
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-body text-label2">After I</span>
          <input className={inputCls} value={draft.stackAnchor} maxLength={80} placeholder="brush my teeth" onChange={(e) => set("stackAnchor", e.target.value)} />
        </div>
      </Field>
      <Field label="2-minute version" hint="On hard days, this still counts.">
        <input className={inputCls} value={draft.twoMinVersion} maxLength={80} placeholder="The tiniest version" onChange={(e) => set("twoMinVersion", e.target.value)} />
      </Field>
      {/* MVP: reminders need cron jobs (lib/features.ts) */}
      {showReminder && FEATURES.CRON_JOBS && (
        <Field label="Reminder">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-body">{draft.reminderTime ? `Every day at ${draft.reminderTime}` : "Off"}</span>
            <Toggle checked={!!draft.reminderTime} onChange={(on) => set("reminderTime", on ? "08:00" : null)} label="Reminder" />
          </div>
          {draft.reminderTime && <TimeWheel value={draft.reminderTime} onChange={(v) => set("reminderTime", v)} />}
        </Field>
      )}
    </div>
  );
}

export function AddHabitSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [draft, setDraft] = useState<HabitDraft>(emptyDraft);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  useEffect(() => {
    if (open) setDraft(emptyDraft);
  }, [open]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="New habit" description="Make it obvious, easy and tiny to start.">
      <HabitForm draft={draft} onChange={setDraft} />
      <PillButton
        block
        loading={pending}
        disabled={!draft.title.trim()}
        onClick={() =>
          start(async () => {
            const r = await createHabit(draft);
            if (!r.ok) return toast(r.error);
            onOpenChange(false);
            toast("Added. Start tiny.");
            router.refresh();
          })
        }
      >
        Add habit
      </PillButton>
    </Sheet>
  );
}

export function EditHabitSheet({ habit, onOpenChange }: { habit: HabitView | null; onOpenChange: (v: boolean) => void }) {
  const [draft, setDraft] = useState<HabitDraft>(emptyDraft);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  useEffect(() => {
    if (habit)
      setDraft({
        title: habit.title,
        track: habit.track,
        icon: (HABIT_ICONS as readonly string[]).includes(habit.icon) ? (habit.icon as HabitIconName) : "Sparkles",
        stackAnchor: habit.stackAnchor,
        twoMinVersion: habit.twoMinVersion,
        reminderTime: habit.reminderTime,
      });
  }, [habit]);
  return (
    <Sheet open={!!habit} onOpenChange={onOpenChange} title="Edit habit">
      <HabitForm draft={draft} onChange={setDraft} />
      <PillButton
        block
        loading={pending}
        disabled={!draft.title.trim()}
        onClick={() =>
          start(async () => {
            const r = await updateHabit({ id: habit!.id, patch: draft });
            if (!r.ok) return toast(r.error);
            onOpenChange(false);
            router.refresh();
          })
        }
      >
        Save
      </PillButton>
      <PillButton
        block
        variant="destructive"
        className="mt-3"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await archiveHabit({ id: habit!.id });
            if (!r.ok) return toast(r.error);
            onOpenChange(false);
            toast("Archived. Your history stays.");
            router.refresh();
          })
        }
      >
        Archive habit
      </PillButton>
    </Sheet>
  );
}

/** "Copy this habit" from a post: habit + its stack + 2-minute version. */
export function CopyHabitSheet({ post, onOpenChange }: { post: FeedPost | null; onOpenChange: (v: boolean) => void }) {
  const p = (post?.payload ?? {}) as Record<string, string>;
  const [anchor, setAnchor] = useState("");
  const [twoMin, setTwoMin] = useState("");
  const [mode, setMode] = useState<"partner" | "solo">("partner");
  const [pending, start] = useTransition();
  const toast = useToast();
  useEffect(() => {
    if (post) {
      setAnchor(p.stackAnchor ?? "");
      setTwoMin(p.twoMinVersion ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post]);
  return (
    <Sheet open={!!post} onOpenChange={onOpenChange} title="Copy this habit" description={post ? `From ${post.author.name}. Make it yours.` : undefined}>
      {post && (
        <>
          <div className="card mb-6 flex items-center gap-3 p-4">
            <HabitIcon icon={p.icon ?? "Sparkles"} track={(p.track as Track) ?? "glow"} />
            <div className="text-body font-bold">{p.habitTitle}</div>
          </div>
          <Field label="Habit stack">
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-body text-label2">After I</span>
              <input className={inputCls} value={anchor} maxLength={80} onChange={(e) => setAnchor(e.target.value)} />
            </div>
          </Field>
          <Field label="2-minute version" hint="On hard days, this still counts.">
            <input className={inputCls} value={twoMin} maxLength={80} onChange={(e) => setTwoMin(e.target.value)} />
          </Field>
          <PillButton
            block
            loading={pending && mode === "partner"}
            disabled={pending}
            onClick={() => {
              setMode("partner");
              start(async () => {
                const r = await copyHabit({ postId: post.id, stackAnchor: anchor, twoMinVersion: twoMin, partner: true });
                if (!r.ok) return toast(r.error);
                onOpenChange(false);
                toast(r.partnerRequested ? `Added. We asked ${post.author.name.split(" ")[0]} to be your partner.` : "Added to your habits.");
              });
            }}
          >
            Do this with {post.author.name.split(" ")[0]}
          </PillButton>
          <p className="mb-3 mt-2 text-center text-[12px] text-label3">Partners see each other&apos;s tick on this habit every day.</p>
          <PillButton
            block
            size="md"
            variant="secondary"
            loading={pending && mode === "solo"}
            disabled={pending}
            onClick={() => {
              setMode("solo");
              start(async () => {
                const r = await copyHabit({ postId: post.id, stackAnchor: anchor, twoMinVersion: twoMin });
                if (!r.ok) return toast(r.error);
                onOpenChange(false);
                toast("Added to your habits.");
              });
            }}
          >
            Just add it
          </PillButton>
        </>
      )}
    </Sheet>
  );
}
