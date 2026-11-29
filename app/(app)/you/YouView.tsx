"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Clock,
  Download,
  Fingerprint,
  Globe,
  ListChecks,
  Lock,
  LogOut,
  Palette,
  Trash2,
  Volume2,
} from "lucide-react";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { Group, Row, Toggle } from "@/components/ui/GroupedList";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Sheet } from "@/components/ui/Sheet";
import { PillButton } from "@/components/ui/PillButton";
import { useToast } from "@/components/ui/Toast";
import { Avatar } from "@/components/Avatar";
import { HabitIcon } from "@/components/HabitIcon";
import { EditHabitSheet, Field, inputCls } from "@/components/HabitSheets";
import { InstallSheet } from "@/components/InstallSheet";
import { TimeWheel } from "@/components/TimeWheel";
import { applyTheme } from "@/components/AppProviders";
import { deleteAccount, updateProfile, updateSettings } from "@/actions/profile";
import { respondToFollow } from "@/actions/follows";
import { unblockUser } from "@/actions/feed";
import { updateHabit } from "@/actions/habits";
import { IDENTITIES } from "@/lib/identity";
import { disablePush, enablePush, pushIsOn } from "@/lib/install";
import type { CurrentUser } from "@/lib/auth";
import type { HabitView } from "@/lib/types";
import type { StreakSnapshot } from "@/lib/streaks";
import { FEATURES } from "@/lib/features";

type Person = { id: string; name: string; picture: string | null };
type SheetName = null | "profile" | "identity" | "habits" | "reminders" | "timezone" | "install" | "delete";

export function YouView({
  user,
  archetype,
  levelName,
  streak,
  habits,
  requests,
  blocked,
  wrappedWeek,
}: {
  user: CurrentUser;
  archetype: string;
  levelName: string;
  streak: StreakSnapshot;
  habits: HabitView[];
  requests: Person[];
  blocked: Person[];
  wrappedWeek: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [sheet, setSheet] = useState<SheetName>(null);
  const [editing, setEditing] = useState<HabitView | null>(null);
  const [isPrivate, setPrivate] = useState(user.isPrivate);
  const [soundOn, setSound] = useState(user.soundOn);
  const [theme, setTheme] = useState(user.theme);
  const [push, setPush] = useState(false);

  useEffect(() => {
    void pushIsOn().then(setPush);
  }, []);

  const save = (patch: Parameters<typeof updateSettings>[0]) =>
    start(async () => {
      const r = await updateSettings(patch);
      if (!r.ok) toast("Couldn't save that.");
      router.refresh();
    });

  const close = (o: boolean) => !o && setSheet(null);

  return (
    <>
      <LargeTitle title="You" eyebrow="Profile & ritual" />
      <div className="px-margin">
        {/* Portrait */}
        <section className="mb-8">
          <div className="flex items-end gap-5">
            <div className="relative">
              <div aria-hidden className="absolute -inset-[5px] rounded-full bg-[conic-gradient(from_200deg,#E8B04B,#B7282E,#E2412B,#E8B04B)] opacity-80" />
              <div className="relative rounded-full bg-bg p-[3px]">
                <Avatar name={user.name} picture={user.picture} size={84} />
              </div>
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <div className="eyebrow !text-[10px]">{levelName} · {archetype.replace(/^The /, "")}</div>
              <div className="display mt-1.5 truncate text-[30px] leading-none">{user.name}</div>
            </div>
          </div>
          {user.identity && (
            <p className="display mt-5 border-l border-accent/60 pl-4 text-[17px] leading-snug text-label2">“{user.identity}”</p>
          )}
          <div className="mt-6 grid grid-cols-3 divide-x divide-[var(--separator)] border-y border-[var(--separator)]">
            {[
              { v: streak.current, l: "Streak" },
              { v: streak.longest, l: "Longest" },
              { v: streak.totalDays, l: "Days" },
            ].map((x) => (
              <div key={x.l} className="px-3 py-4 first:pl-0">
                <div className="flex items-baseline justify-between">
                  <span className="display tabular text-[32px] leading-none">{x.v}</span>
                </div>
                <div className="eyebrow mt-2 !text-[9px] !tracking-[0.2em]">{x.l}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-4 text-[11px] font-bold uppercase tracking-[0.2em]">
            <Link href={`/u/${user.id}`} className="text-label2 active:opacity-60">Public profile ↗</Link>
            <button onClick={() => setSheet("profile")} className="uppercase tracking-[0.2em] text-label2 active:opacity-60">Edit profile</button>
          </div>
        </section>

        {/* Featured: Weekly Wrapped */}
        <Link href={`/wrapped/${wrappedWeek}`} className="relative mb-10 block overflow-hidden rounded-card bg-grad-sunrise p-5 text-[#FBF0E6] active:scale-[0.99]">
          <div className="relative">
            <div className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/75">Weekly Wrapped</div>
            <div className="display mt-2 text-[26px] leading-tight">Your week,<br />as a story.</div>
            <div className="mt-4 text-[11px] font-bold uppercase tracking-[0.22em] text-white/85">Open ↗</div>
          </div>
        </Link>

        {requests.length > 0 && (
          <Group header="Follow requests" index="—">
            {requests.map((p) => (
              <Row
                key={p.id}
                label={p.name}
                right={
                  <span className="flex gap-2">
                    <PillButton size="sm" onClick={() => start(async () => void (await respondToFollow({ targetId: p.id, accept: true }), router.refresh()))}>
                      Accept
                    </PillButton>
                    <PillButton size="sm" variant="secondary" onClick={() => start(async () => void (await respondToFollow({ targetId: p.id, accept: false }), router.refresh()))}>
                      Decline
                    </PillButton>
                  </span>
                }
              />
            ))}
          </Group>
        )}

        <Group header="Ritual" index="01">
          <Row icon={Fingerprint} iconBg="#A88BC9" label="Identity" sublabel={user.identity} onClick={() => setSheet("identity")} />
          <Row icon={ListChecks} iconBg="#7FA650" label="Habits" value={String(habits.length)} onClick={() => setSheet("habits")} />
          {/* MVP: reminders need cron jobs (lib/features.ts) */}
          {FEATURES.CRON_JOBS && (
            <Row icon={Clock} iconBg="#E8B04B" label="Reminders" value={String(habits.filter((h) => h.reminderTime).length)} onClick={() => setSheet("reminders")} />
          )}
          <Row icon={Globe} iconBg="#6F8CC0" label="Timezone" value={user.timezone} onClick={() => setSheet("timezone")} />
        </Group>

        <Group header="Privacy" index="02" footer="Private accounts approve every follower. Your posts never show public like or follower counts.">
          <Row
            icon={Lock}
            iconBg="#B5ADA3"
            label="Private account"
            right={
              <Toggle
                label="Private account"
                checked={isPrivate}
                onChange={(v) => {
                  setPrivate(v);
                  save({ isPrivate: v });
                }}
              />
            }
          />
        </Group>

        <Group header="App" index="03">
          <Row
            icon={Bell}
            iconBg="#E8B04B"
            label="Notifications"
            right={
              <Toggle
                label="Notifications"
                checked={push}
                onChange={async (v) => {
                  if (v) {
                    const r = await enablePush();
                    setPush(r === "granted");
                    if (r !== "granted") toast(r === "denied" ? "Notifications are blocked in your browser settings." : "Install the app to turn on notifications.");
                  } else {
                    await disablePush();
                    setPush(false);
                  }
                }}
              />
            }
          />
          <Row
            icon={Volume2}
            iconBg="#E2412B"
            label="Sound"
            right={
              <Toggle
                label="Sound"
                checked={soundOn}
                onChange={(v) => {
                  setSound(v);
                  save({ soundOn: v });
                }}
              />
            }
          />
          <div className="px-4 py-3">
            <div className="mb-1 flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full text-[#2E4A7D] shadow-[inset_0_0_0_1px_rgba(46,74,125,0.5)] [color:#6F8CC0]">
                <Palette className="h-[17px] w-[17px]" strokeWidth={1.6} />
              </span>
              <span className="text-[16px]">Theme</span>
            </div>
            <SegmentedControl
              value={theme}
              onChange={(v) => {
                setTheme(v);
                applyTheme(v);
                save({ theme: v });
              }}
              options={[
                { value: "system", label: "System" },
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
              ]}
            />
          </div>
          <Row icon={Download} iconBg="#7FA650" label="Install app" onClick={() => setSheet("install")} />
        </Group>

        {blocked.length > 0 && (
          <Group header="Blocked" index="04">
            {blocked.map((p) => (
              <Row
                key={p.id}
                label={p.name}
                right={
                  <PillButton size="sm" variant="secondary" onClick={() => start(async () => void (await unblockUser({ targetId: p.id }), router.refresh()))}>
                    Unblock
                  </PillButton>
                }
              />
            ))}
          </Group>
        )}

        <Group header="Session" index="05">
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3 active:bg-fill">
              <span className="flex h-9 w-9 items-center justify-center rounded-full text-label2 shadow-[inset_0_0_0_1px_var(--hairline)]">
                <LogOut className="h-[17px] w-[17px]" strokeWidth={1.6} />
              </span>
              <span className="text-[16px]">Log out</span>
            </button>
          </form>
          <Row icon={Trash2} iconBg="#C4372B" label="Delete account" destructive onClick={() => setSheet("delete")} chevron={false} />
        </Group>
        <div className="flex flex-col items-center gap-2 pb-8 pt-2">
          <span className="display text-[16px] tracking-[0.2em] text-label3">One step a day</span>
          <span className="text-[10px] uppercase tracking-[0.3em] text-label3">37x · 1% better a day</span>
        </div>
      </div>

      <ProfileSheet open={sheet === "profile"} onOpenChange={close} user={user} />
      <IdentitySheet open={sheet === "identity"} onOpenChange={close} current={user.identity} />
      <Sheet open={sheet === "habits"} onOpenChange={close} title="Habits" description="Tap to edit or archive. Archived habits keep their history.">
        <div className="space-y-2">
          {habits.map((h) => (
            <button
              key={h.id}
              onClick={() => {
                setSheet(null);
                setTimeout(() => setEditing(h), 250);
              }}
              className="card flex w-full items-center gap-3 p-3 text-left active:opacity-80"
            >
              <HabitIcon icon={h.icon} track={h.track} size={36} />
              <span className="flex-1">
                <span className="display block text-[18px]">{h.title}</span>
                <span className="block text-footnote text-label2">{h.stackAnchor ? `After I ${h.stackAnchor}` : "No stack yet"}</span>
              </span>
            </button>
          ))}
        </div>
        <Link href="/today" className="mt-4 block text-center text-subhead font-bold text-accent" onClick={() => setSheet(null)}>
          Add a habit from Today
        </Link>
      </Sheet>
      <RemindersSheet open={sheet === "reminders"} onOpenChange={close} habits={habits} />
      <TimezoneSheet open={sheet === "timezone"} onOpenChange={close} current={user.timezone} onSave={(tz) => save({ timezone: tz })} />
      <InstallSheet open={sheet === "install"} onOpenChange={close} />
      <DeleteSheet open={sheet === "delete"} onOpenChange={close} pending={pending} />
      <EditHabitSheet habit={editing} onOpenChange={(o) => !o && setEditing(null)} />
    </>
  );
}

function ProfileSheet({ open, onOpenChange, user }: { open: boolean; onOpenChange: (v: boolean) => void; user: CurrentUser }) {
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Edit profile">
      <Field label="Name">
        <input className={inputCls} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Bio" hint={`${bio.length}/160`}>
        <textarea className={`${inputCls} h-24 resize-none py-3`} value={bio} maxLength={160} onChange={(e) => setBio(e.target.value)} />
      </Field>
      <PillButton
        block
        loading={pending}
        disabled={!name.trim()}
        onClick={() =>
          start(async () => {
            const r = await updateProfile({ name, bio });
            if (!r.ok) return toast(r.error);
            onOpenChange(false);
            router.refresh();
          })
        }
      >
        Save
      </PillButton>
    </Sheet>
  );
}

function IdentitySheet({ open, onOpenChange, current }: { open: boolean; onOpenChange: (v: boolean) => void; current: string }) {
  const [value, setValue] = useState(current);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Identity" description="Who are you becoming?">
      <div className="space-y-2">
        {IDENTITIES.map((i) => (
          <button
            key={i.key}
            onClick={() => setValue(i.statement)}
            className={`card w-full p-4 text-left text-body font-bold ${value === i.statement ? "ring-2 ring-accent" : ""}`}
          >
            {i.statement}
          </button>
        ))}
      </div>
      <Field label="Or write your own">
        <input className={inputCls} value={value} maxLength={120} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <PillButton
        block
        loading={pending}
        disabled={value.trim().length < 3}
        onClick={() =>
          start(async () => {
            await updateProfile({ identity: value.trim() });
            onOpenChange(false);
            router.refresh();
          })
        }
      >
        Save
      </PillButton>
    </Sheet>
  );
}

function RemindersSheet({ open, onOpenChange, habits }: { open: boolean; onOpenChange: (v: boolean) => void; habits: HabitView[] }) {
  const [times, setTimes] = useState<Record<string, string | null>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  useEffect(() => {
    if (open) setTimes(Object.fromEntries(habits.map((h) => [h.id, h.reminderTime])));
  }, [open, habits]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Reminders" description="A nudge at the right moment makes it obvious.">
      <div className="space-y-2">
        {habits.map((h) => (
          <div key={h.id} className="card p-3">
            <div className="flex items-center gap-3">
              <HabitIcon icon={h.icon} track={h.track} size={32} />
              <button className="flex-1 text-left" onClick={() => times[h.id] && setOpenId(openId === h.id ? null : h.id)}>
                <div className="text-body font-bold">{h.title}</div>
                <div className="tabular text-footnote text-label2">{times[h.id] ? `Every day at ${times[h.id]}` : "Off"}</div>
              </button>
              <Toggle
                label={`Reminder for ${h.title}`}
                checked={!!times[h.id]}
                onChange={(v) => {
                  setTimes((t) => ({ ...t, [h.id]: v ? "08:00" : null }));
                  setOpenId(v ? h.id : null);
                }}
              />
            </div>
            {openId === h.id && times[h.id] && (
              <div className="mt-3">
                <TimeWheel value={times[h.id]!} onChange={(v) => setTimes((t) => ({ ...t, [h.id]: v }))} />
              </div>
            )}
          </div>
        ))}
      </div>
      <PillButton
        className="mt-6"
        block
        loading={pending}
        onClick={() =>
          start(async () => {
            await Promise.all(
              habits
                .filter((h) => (times[h.id] ?? null) !== h.reminderTime)
                .map((h) => updateHabit({ id: h.id, patch: { reminderTime: times[h.id] ?? null } })),
            );
            onOpenChange(false);
            router.refresh();
          })
        }
      >
        Save
      </PillButton>
    </Sheet>
  );
}

function TimezoneSheet({
  open,
  onOpenChange,
  current,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  current: string;
  onSave: (tz: string) => void;
}) {
  const [q, setQ] = useState("");
  const zones = useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    } catch {
      return ["UTC"];
    }
  }, []);
  const detected = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";
  const list = zones.filter((z) => z.toLowerCase().includes(q.toLowerCase())).slice(0, 60);
  const pick = (z: string) => {
    onSave(z);
    onOpenChange(false);
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Timezone" description={`"Today" is always counted in this timezone. Now: ${current}`}>
      <PillButton block variant="secondary" size="md" onClick={() => pick(detected)}>
        Use this device ({detected})
      </PillButton>
      <input className={`${inputCls} mt-4`} placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-3 max-h-[40dvh] overflow-y-auto">
        {list.map((z) => (
          <button key={z} onClick={() => pick(z)} className={`block w-full rounded-[10px] px-3 py-2.5 text-left text-body active:bg-fill ${z === current ? "font-bold text-accent" : ""}`}>
            {z.replace(/_/g, " ")}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function DeleteSheet({ open, onOpenChange, pending }: { open: boolean; onOpenChange: (v: boolean) => void; pending: boolean }) {
  const [text, setText] = useState("");
  const [busy, start] = useTransition();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Delete account" description="This permanently deletes your habits, streaks, posts, photos and badges. It can't be undone.">
      <Field label='Type "DELETE" to confirm'>
        <input className={inputCls} value={text} onChange={(e) => setText(e.target.value)} autoCapitalize="characters" />
      </Field>
      <PillButton block variant="destructive" loading={busy || pending} disabled={text !== "DELETE"} onClick={() => start(async () => void (await deleteAccount({ confirm: text })))}>
        Delete my account
      </PillButton>
    </Sheet>
  );
}
