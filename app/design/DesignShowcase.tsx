"use client";

import { useState } from "react";
import { Bell, Lock } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import { PillButton } from "@/components/ui/PillButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Group, Row, Toggle } from "@/components/ui/GroupedList";
import { Skeleton, PostSkeleton } from "@/components/ui/Skeleton";
import { NumberRoll } from "@/components/ui/NumberRoll";
import { Sheet } from "@/components/ui/Sheet";
import { Flame } from "@/components/Flame";
import { ProgressRing } from "@/components/ProgressRing";
import { HabitCard } from "@/components/HabitCard";
import { IdentityCard } from "@/components/IdentityCard";
import { Curve } from "@/components/Curve";
import { Heatmap } from "@/components/Heatmap";
import { BadgeGrid } from "@/components/BadgeGrid";
import { MilestoneOverlay, type Milestone } from "@/components/MilestoneOverlay";
import { TimeWheel } from "@/components/TimeWheel";
import { applyTheme } from "@/components/AppProviders";
import { motionPresets } from "@/lib/motion";
import { addDays } from "@/lib/dates";
import type { HabitView } from "@/lib/types";

const COLORS = [
  ["bg", "rgb(var(--bg))"],
  ["surface", "rgb(var(--surface))"],
  ["surface2", "rgb(var(--surface2))"],
  ["label", "rgb(var(--label))"],
  ["label2", "var(--label2)"],
  ["separator", "var(--separator)"],
];
const GRADIENTS = [
  ["Glow", "linear-gradient(135deg,#D94A6A,#F0A58F)"],
  ["Vital", "linear-gradient(135deg,#7FA650,#2F8A7A)"],
  ["Brand", "linear-gradient(135deg,#E2412B,#B7282E)"],
  ["Core", "#E8B04B"],
];
const TYPE = [
  ["Large title 34", "display text-large-title"],
  ["Title 1 · 28", "text-title1 font-bold"],
  ["Title 2 · 22", "text-title2 font-bold"],
  ["Title 3 · 20", "text-title3 font-bold"],
  ["Body · 17", "text-body"],
  ["Subheadline · 15", "text-subhead"],
  ["Footnote · 13", "text-footnote"],
  ["Caption · 12", "text-caption"],
];

const demoHabit: HabitView = {
  id: "demo",
  title: "Morning skincare",
  track: "glow",
  icon: "Sparkles",
  stackAnchor: "brush my teeth",
  twoMinVersion: "Cleanser and SPF only",
  reminderTime: null,
  order: 0,
  streak: 12,
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-12">
      <h2 className="eyebrow mb-4">{title}</h2>
      {children}
    </section>
  );
}

function Inner() {
  const toast = useToast();
  const [seg, setSeg] = useState<"a" | "b">("a");
  const [on, setOn] = useState(true);
  const [n, setN] = useState(42);
  const [sheet, setSheet] = useState(false);
  const [done, setDone] = useState<{ isTwoMin: boolean } | null>(null);
  const [ring, setRing] = useState(0.6);
  const [flare, setFlare] = useState(0);
  const [time, setTime] = useState("07:30");
  const [ms, setMs] = useState<Milestone | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const counts = Object.fromEntries(Array.from({ length: 84 }, (_, i) => [addDays(today, -i), (i * 7) % 5]));
  const card = { archetype: "The Glow Builder", levelName: "Builder", level: 2, day: 34, streak: 31, name: "Demo User", statement: "I'm someone who glows inside and out" };

  return (
    <div className="pt-safe mx-auto max-w-app px-margin pb-24">
      <div className="flex items-center justify-between pb-6 pt-10">
        <h1 className="display text-large-title">Design system</h1>
        <SegmentedControl
          value={seg}
          onChange={(v) => {
            setSeg(v);
            applyTheme(v === "a" ? "dark" : "light");
          }}
          options={[
            { value: "a", label: "Dark" },
            { value: "b", label: "Light" },
          ]}
        />
      </div>

      <Section title="Colour">
        <div className="grid grid-cols-3 gap-3">
          {COLORS.map(([k, v]) => (
            <div key={k} className="card overflow-hidden">
              <div className="h-14 hairline" style={{ background: v }} />
              <div className="p-2 text-caption">{k}</div>
            </div>
          ))}
          {GRADIENTS.map(([k, v]) => (
            <div key={k} className="card overflow-hidden">
              <div className="h-14" style={{ background: v }} />
              <div className="p-2 text-caption">{k}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type scale">
        {TYPE.map(([label, cls]) => (
          <div key={label} className={`${cls} mb-2`}>
            {label}
          </div>
        ))}
        <button onClick={() => setN((x) => x + 7)} className="mt-4 text-hero font-bold">
          <NumberRoll value={n} />
        </button>
        <p className="text-footnote text-label2">Hero number · tap to roll</p>
      </Section>

      <Section title="The flame">
        <div className="flex items-end justify-between">
          {(["ember", "gold", "blue", "embers"] as const).map((t) => (
            <div key={t} className="flex flex-col items-center gap-2">
              <Flame size={60} tier={t} flare={flare} />
              <span className="text-caption text-label2">{t}</span>
            </div>
          ))}
        </div>
        <PillButton size="sm" variant="secondary" className="mt-4" onClick={() => setFlare((f) => f + 1)}>
          Flare
        </PillButton>
      </Section>

      <Section title="Progress ring">
        <div className="flex items-center gap-6">
          <ProgressRing value={ring} size={140} stroke={10} complete={ring >= 1}>
            <span className="tabular text-title2 font-bold">{Math.round(ring * 100)}%</span>
          </ProgressRing>
          <PillButton size="sm" variant="secondary" onClick={() => setRing((r) => (r >= 1 ? 0.2 : Math.min(1, r + 0.2)))}>
            Advance
          </PillButton>
        </div>
      </Section>

      <Section title="Habit card · hold to complete">
        <HabitCard habit={demoHabit} done={done} onComplete={(two) => setDone({ isTwoMin: two })} />
        <PillButton size="sm" variant="ghost" className="mt-2" onClick={() => setDone(null)}>
          Reset
        </PillButton>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-3">
          <PillButton size="md">Primary</PillButton>
          <PillButton size="md" variant="secondary">
            Secondary
          </PillButton>
          <PillButton size="md" variant="white">
            White
          </PillButton>
          <PillButton size="md" variant="destructive">
            Destructive
          </PillButton>
          <PillButton size="md" loading>
            Loading
          </PillButton>
        </div>
      </Section>

      <Section title="Grouped list">
        <Group header="Settings" footer="Footers explain consequences.">
          <Row icon={Bell} iconBg="#C4372B" label="Notifications" right={<Toggle checked={on} onChange={setOn} label="Notifications" />} />
          <Row icon={Lock} iconBg="#5E5954" label="Private account" value="Off" onClick={() => toast("Row tapped")} />
        </Group>
      </Section>

      <Section title="Time wheel">
        <TimeWheel value={time} onChange={setTime} />
        <p className="tabular mt-2 text-footnote text-label2">{time}</p>
      </Section>

      <Section title="Sheet · toast · milestone">
        <div className="flex flex-wrap gap-3">
          <PillButton size="md" variant="secondary" onClick={() => setSheet(true)}>
            Open sheet
          </PillButton>
          <PillButton size="md" variant="secondary" onClick={() => toast({ message: "Vote cast.", action: { label: "Undo", onClick: () => {} } })}>
            Toast
          </PillButton>
          <PillButton size="md" variant="secondary" onClick={() => setMs({ days: 30, title: "30-day streak", subtitle: "Thirty days. Your flame turned gold.", card })}>
            Milestone
          </PillButton>
        </div>
      </Section>

      <Section title="Identity card">
        <div className="mx-auto w-[75%]">
          <IdentityCard {...card} />
        </div>
      </Section>

      <Section title="1% curve">
        <div className="card p-4">
          <Curve days={34} />
        </div>
      </Section>

      <Section title="Heatmap">
        <div className="card p-4">
          <Heatmap counts={counts} today={today} max={4} />
        </div>
      </Section>

      <Section title="Badges">
        <BadgeGrid earned={[{ kind: "first_checkin", earnedAt: "" }, { kind: "streak_7", earnedAt: "" }, { kind: "first_proof", earnedAt: "" }]} />
      </Section>

      <Section title="Skeletons">
        <Skeleton className="mb-3 h-4 w-40" />
        <PostSkeleton />
      </Section>

      <Section title="Motion presets">
        <pre className="card overflow-x-auto p-4 text-caption">{JSON.stringify(motionPresets, null, 2)}</pre>
      </Section>

      <Sheet open={sheet} onOpenChange={setSheet} title="Bottom sheet" description="Drag down to dismiss. The page scales behind it.">
        <p className="pb-8 text-body text-label2">Frosted material, 28px corners, rubber-band drag.</p>
      </Sheet>
      <MilestoneOverlay milestone={ms} onClose={() => setMs(null)} />
    </div>
  );
}

export function DesignShowcase() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <div vaul-drawer-wrapper="">
          <Inner />
        </div>
      </ToastProvider>
    </MotionConfig>
  );
}
