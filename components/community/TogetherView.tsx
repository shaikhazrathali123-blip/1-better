"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Plus, Users } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { HabitIcon } from "@/components/HabitIcon";
import { PillButton } from "@/components/ui/PillButton";
import { useToast } from "@/components/ui/Toast";
import { endPartnership, joinChallenge, leaveChallenge, markActivityRead, respondToPartner } from "@/actions/community";
import { listContainer, listItem } from "@/lib/motion";
import { TRACKS, type Track } from "@/lib/presets";
import { cn, timeAgo } from "@/lib/utils";
import type { ActivityView, ChallengeView, CommunityData, PartnerView } from "@/lib/types";
import { CreateCrewSheet, CrewCard, SectionKicker } from "./CrewParts";

const MAX_CREWS = 3;

export function TogetherView({ data }: { data: CommunityData }) {
  const [creating, setCreating] = useState(false);
  const { crews, partners, challenges, activity } = data;

  return (
    <div className="pb-6">
      <SectionKicker
        index="01"
        label="Crews"
        right={
          crews.length > 0 && crews.length < MAX_CREWS ? (
            <button onClick={() => setCreating(true)} className="flex items-center gap-1 text-accent" aria-label="Start another crew">
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} /> New
            </button>
          ) : null
        }
      />
      {crews.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-hidden p-6">
          <Users className="h-7 w-7 text-accent" strokeWidth={1.6} />
          <div className="display mt-3 text-title2">Habits stick when someone&apos;s counting on you.</div>
          <p className="mt-2 text-subhead text-label2">
            Start a crew of 3 to 8 friends. You share one streak, and it only grows on days everyone shows up.
          </p>
          <PillButton className="mt-5" block size="md" onClick={() => setCreating(true)}>
            Start a crew
          </PillButton>
        </motion.div>
      ) : (
        <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-3">
          {crews.map((c) => (
            <CrewCard key={c.id} crew={c} />
          ))}
        </motion.div>
      )}

      <SectionKicker index="02" label="Habit partners" />
      <Partners partners={partners} />

      <SectionKicker index="03" label="Challenges" />
      <Challenges challenges={challenges} />

      <SectionKicker index="04" label="Activity" />
      <Activity items={activity} />

      <CreateCrewSheet open={creating} onOpenChange={setCreating} />
    </div>
  );
}

/* ───────────── Partners ───────────── */

function Partners({ partners }: { partners: PartnerView[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  if (!partners.length) {
    return (
      <div className="card p-5 text-subhead text-label2">
        See a habit you like in the feed? Tap <span className="font-bold text-label">Copy</span>, then{" "}
        <span className="font-bold text-label">Do this with them</span>. You&apos;ll each see the other&apos;s tick.
      </div>
    );
  }
  return (
    <div className="card overflow-hidden [&>*+*]:shadow-[inset_0_0.5px_0_var(--separator)]">
      {partners.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Link href={`/u/${p.other.id}`} className="relative shrink-0">
            <Avatar name={p.other.name} picture={p.other.picture} size={40} />
            {p.status === "active" && p.other.doneToday && (
              <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-matcha text-white">
                <Check className="h-3 w-3" strokeWidth={3.5} />
              </span>
            )}
          </Link>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[16px]">
              <span className="display">{p.other.name.split(" ")[0]}</span> <span className="text-label2">· {p.title}</span>
            </div>
            <div className="truncate text-[12px] text-label2">
              {p.status === "pending"
                ? p.direction === "incoming"
                  ? "Wants to do this with you"
                  : "Request sent"
                : p.other.doneToday && p.meDoneToday
                  ? "Both done today 🤝"
                  : p.other.doneToday
                    ? "They did it. Your turn."
                    : p.meDoneToday
                      ? "You did it. Waiting on them."
                      : "Neither of you yet today"}
            </div>
          </div>
          {p.status === "pending" && p.direction === "incoming" ? (
            <div className="flex w-full gap-2 pl-[52px]">
              <PillButton
                size="sm"
                loading={pending}
                onClick={() =>
                  start(async () => {
                    await respondToPartner({ id: p.id, accept: true });
                    toast("You're partners now.");
                    router.refresh();
                  })
                }
                className="flex-1"
              >
                Accept
              </PillButton>
              <PillButton
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    await respondToPartner({ id: p.id, accept: false });
                    router.refresh();
                  })
                }
              >
                No
              </PillButton>
            </div>
          ) : (
            <PillButton
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await endPartnership({ id: p.id });
                  toast(p.status === "pending" ? "Request cancelled." : "Partnership ended. The habit stays yours.");
                  router.refresh();
                })
              }
            >
              {p.status === "pending" ? "Cancel" : "End"}
            </PillButton>
          )}
        </div>
      ))}
    </div>
  );
}

/* ───────────── Challenges ───────────── */

function Challenges({ challenges }: { challenges: ChallengeView[] }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const sorted = [...challenges].sort((a, b) => Number(!!b.mine) - Number(!!a.mine) || b.participants - a.participants);

  return (
    <div className="-mx-margin flex snap-x snap-mandatory gap-3 overflow-x-auto px-margin pb-1 [scrollbar-width:none]">
      {sorted.map((c) => {
        const track = TRACKS[c.track as Track];
        return (
          <div key={c.key} className="card flex w-[78%] shrink-0 snap-start flex-col p-4">
            <div className="flex items-center gap-3">
              <HabitIcon icon={c.icon} track={c.track as Track} size={38} />
              <div className="eyebrow !text-[10px]">
                {c.days} days · {track.name}
              </div>
            </div>
            <div className="display mt-3 text-[19px] leading-tight">{c.title}</div>
            <p className="mt-1 text-footnote text-label2">{c.blurb}</p>
            {/* Shared counter, never a leaderboard */}
            <div className="mt-4 flex items-baseline gap-2">
              <span className="display tabular text-[28px] leading-none">{c.showedUpToday}</span>
              <span className="text-[12px] text-label2">
                showed up today · {c.participants} {c.participants === 1 ? "person" : "people"} in
              </span>
            </div>
            {c.mine ? (
              <>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-fill">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (c.mine.done / c.days) * 100)}%`, background: track.gradient }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[12px] text-label2">
                  <span>{c.mine.complete ? "Complete ✦" : `Day ${c.mine.day} · ${c.mine.done}/${c.days} votes`}</span>
                  <button
                    className="font-bold text-label3"
                    disabled={busy === c.key}
                    onClick={() => {
                      setBusy(c.key);
                      start(async () => {
                        await leaveChallenge({ key: c.key });
                        setBusy(null);
                        toast("Left the challenge.");
                        router.refresh();
                      });
                    }}
                  >
                    Leave
                  </button>
                </div>
              </>
            ) : (
              <PillButton
                className="mt-4"
                size="sm"
                variant="secondary"
                loading={busy === c.key}
                onClick={() => {
                  setBusy(c.key);
                  start(async () => {
                    const r = await joinChallenge({ key: c.key });
                    setBusy(null);
                    if (!r.ok) return toast(r.error);
                    toast("Joined. It's on your Today list.");
                    router.refresh();
                  });
                }}
              >
                Join challenge
              </PillButton>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ───────────── Activity ───────────── */

const KIND_EMOJI: Record<string, string> = {
  nudge: "👋",
  hug: "🫂",
  crew_last: "🔥",
  crew_join: "🎉",
  embers: "🕯️",
  partner_request: "🤝",
  partner_accept: "🤝",
  partner_done: "✓",
};

function Activity({ items }: { items: ActivityView[] }) {
  useEffect(() => {
    if (items.some((i) => i.unread)) void markActivityRead();
  }, [items]);

  if (!items.length) {
    return <div className="card p-5 text-subhead text-label2">Cheers, nudges and crew news land here.</div>;
  }
  return (
    <div className="card overflow-hidden [&>*+*]:shadow-[inset_0_0.5px_0_var(--separator)]">
      {items.map((a) => (
        <Link key={a.id} href={a.url} className={cn("flex items-center gap-3 px-4 py-3 transition-colors active:bg-fill", a.unread && "bg-accent/[0.06]")}>
            {a.from ? (
              <Avatar name={a.from.name} picture={a.from.picture} size={34} />
            ) : (
              <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-fill text-[16px]">{KIND_EMOJI[a.kind] ?? "·"}</span>
            )}
            <span className="min-w-0 flex-1 text-subhead">{a.text}</span>
            <span className="shrink-0 text-[11px] text-label3">{timeAgo(a.createdAt)}</span>
            {a.unread && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-label="New" />}
        </Link>
      ))}
    </div>
  );
}
