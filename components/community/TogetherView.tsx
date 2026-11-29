"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, ChevronRight, Plus, Users } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { HabitIcon } from "@/components/HabitIcon";
import { PillButton } from "@/components/ui/PillButton";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { endPartnership, joinChallenge, leaveChallenge, respondToPartner } from "@/actions/community";
import { listContainer } from "@/lib/motion";
import { TRACKS, type Track } from "@/lib/presets";
import { cn, timeAgo } from "@/lib/utils";
import type { ActivityView, ChallengeView, CommunityData, PartnerView } from "@/lib/types";
import { CreateCrewSheet, CrewCard } from "./CrewParts";

const MAX_CREWS = 3;

/** Quiet section label. No numbers, no rules: just the word. */
export function Label({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 mt-8 flex items-center justify-between text-[13px] font-semibold text-label2 first:mt-0">
      <span>{children}</span>
      {right}
    </div>
  );
}

/**
 * The top of Circle: your people. Crews and partners, nothing else.
 * Everything secondary (challenges, activity) lives one tap away.
 */
export function People({ data, onOpenChallenges }: { data: CommunityData; onOpenChallenges: () => void }) {
  const [creating, setCreating] = useState(false);
  const { crews, partners, challenges } = data;
  const inChallenges = challenges.filter((c) => c.mine && !c.mine.complete).length;

  return (
    <div>
      {crews.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <Users className="h-7 w-7 text-accent" strokeWidth={1.6} />
          <div className="display mt-3 text-title2">Habits stick when someone&apos;s counting on you.</div>
          <p className="mt-2 text-subhead text-label2">Start a crew with 3 to 8 friends. You share one streak.</p>
          <PillButton className="mt-5" block size="md" onClick={() => setCreating(true)}>
            Start a crew
          </PillButton>
        </motion.div>
      ) : (
        <>
          <Label
            right={
              crews.length < MAX_CREWS ? (
                <button onClick={() => setCreating(true)} className="flex items-center gap-0.5 text-accent" aria-label="Start another crew">
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.5} /> New
                </button>
              ) : null
            }
          >
            Crews
          </Label>
          <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-3">
            {crews.map((c) => (
              <CrewCard key={c.id} crew={c} />
            ))}
          </motion.div>
        </>
      )}

      {partners.length > 0 && (
        <>
          <Label>Partners</Label>
          <Partners partners={partners} />
        </>
      )}

      <button
        onClick={onOpenChallenges}
        className="card mt-3 flex w-full items-center gap-3 px-4 py-3.5 text-left transition-transform active:scale-[0.985]"
      >
        <span className="flex-1 text-[15px]">Challenges</span>
        <span className="text-[13px] text-label2">{inChallenges ? `${inChallenges} active` : "Join one"}</span>
        <ChevronRight className="h-4 w-4 text-label3" strokeWidth={2.5} />
      </button>

      <CreateCrewSheet open={creating} onOpenChange={setCreating} />
    </div>
  );
}

/* ───────────── Partners ───────────── */

function partnerLine(p: PartnerView): string {
  if (p.status === "pending") return p.direction === "incoming" ? "Wants to do this with you" : "Request sent";
  if (p.other.doneToday && p.meDoneToday) return "Both done today";
  if (p.other.doneToday) return "They did it. Your turn.";
  if (p.meDoneToday) return "Waiting on them";
  return "Not yet today";
}

function Partners({ partners }: { partners: PartnerView[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<PartnerView | null>(null);

  const respond = (p: PartnerView, accept: boolean) =>
    start(async () => {
      await respondToPartner({ id: p.id, accept });
      if (accept) toast("You're partners now.");
      router.refresh();
    });

  return (
    <>
      <div className="card overflow-hidden [&>*+*]:shadow-[inset_0_0.5px_0_var(--separator)]">
        {partners.map((p) => {
          const incoming = p.status === "pending" && p.direction === "incoming";
          return (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3">
              <button onClick={() => setOpen(p)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="relative shrink-0">
                  <span className={cn("block rounded-full", p.status === "active" && !p.other.doneToday && "opacity-50 grayscale")}>
                    <Avatar name={p.other.name} picture={p.other.picture} size={40} />
                  </span>
                  {p.status === "active" && p.other.doneToday && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-matcha text-white">
                      <Check className="h-3 w-3" strokeWidth={3.5} />
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px]">
                    <span className="display">{p.other.name.split(" ")[0]}</span> <span className="text-label2">· {p.title}</span>
                  </span>
                  <span className="block truncate text-[12px] text-label2">{partnerLine(p)}</span>
                </span>
              </button>
              {incoming && (
                <PillButton size="sm" loading={pending} onClick={() => respond(p, true)}>
                  Accept
                </PillButton>
              )}
            </div>
          );
        })}
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)} title={open ? open.other.name.split(" ")[0] : ""} description={open?.title}>
        {open && (
          <div className="space-y-2.5">
            <p className="mb-4 text-subhead text-label2">{partnerLine(open)}</p>
            <PillButton block size="md" variant="secondary" onClick={() => (setOpen(null), router.push(`/u/${open.other.id}`))}>
              View profile
            </PillButton>
            {open.status === "pending" && open.direction === "incoming" ? (
              <PillButton
                block
                size="md"
                variant="ghost"
                disabled={pending}
                onClick={() => {
                  respond(open, false);
                  setOpen(null);
                }}
              >
                Decline
              </PillButton>
            ) : (
              <PillButton
                block
                size="md"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    await endPartnership({ id: open.id });
                    toast(open.status === "pending" ? "Request cancelled." : "Partnership ended. The habit stays yours.");
                    setOpen(null);
                    router.refresh();
                  })
                }
              >
                {open.status === "pending" ? "Cancel request" : "End partnership"}
              </PillButton>
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}

/* ───────────── Challenges (one tap away) ───────────── */

export function ChallengesSheet({ challenges, open, onOpenChange }: { challenges: ChallengeView[]; open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const sorted = [...challenges].sort((a, b) => Number(!!b.mine) - Number(!!a.mine) || b.participants - a.participants);

  const run = (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    start(async () => {
      await fn();
      setBusy(null);
      router.refresh();
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Challenges" description="Same habit, same days, lots of people. Joining adds it to Today.">
      <div className="card overflow-hidden [&>*+*]:shadow-[inset_0_0.5px_0_var(--separator)]">
        {sorted.map((c) => {
          const track = TRACKS[c.track as Track];
          return (
            <div key={c.key} className="flex items-center gap-3 px-4 py-3.5">
              <HabitIcon icon={c.icon} track={c.track as Track} size={38} />
              <div className="min-w-0 flex-1">
                <div className="display truncate text-[16px] leading-tight">{c.title}</div>
                {c.mine ? (
                  <>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-fill">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (c.mine.done / c.days) * 100)}%`, background: track.gradient }} />
                    </div>
                    <div className="mt-1 text-[12px] text-label2">{c.mine.complete ? "Complete ✦" : `Day ${c.mine.day} of ${c.days}`}</div>
                  </>
                ) : (
                  <div className="mt-0.5 truncate text-[12px] text-label2">
                    {c.days} days · {c.showedUpToday} showed up today
                  </div>
                )}
              </div>
              {c.mine ? (
                <button
                  className="text-[13px] font-semibold text-label3"
                  disabled={busy === c.key}
                  onClick={() =>
                    run(c.key, async () => {
                      await leaveChallenge({ key: c.key });
                      toast("Left the challenge.");
                    })
                  }
                >
                  Leave
                </button>
              ) : (
                <PillButton
                  size="sm"
                  variant="secondary"
                  loading={busy === c.key}
                  onClick={() =>
                    run(c.key, async () => {
                      const r = await joinChallenge({ key: c.key });
                      toast(r.ok ? "Joined. It's on your Today list." : r.error);
                    })
                  }
                >
                  Join
                </PillButton>
              )}
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

/* ───────────── Activity (behind the bell) ───────────── */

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

export function ActivitySheet({ items, open, onOpenChange }: { items: ActivityView[]; open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Activity">
      {!items.length ? (
        <p className="pb-6 text-subhead text-label2">Cheers, nudges and crew news land here.</p>
      ) : (
        <div className="card overflow-hidden [&>*+*]:shadow-[inset_0_0.5px_0_var(--separator)]">
          {items.map((a) => (
            <Link
              key={a.id}
              href={a.url}
              onClick={() => onOpenChange(false)}
              className={cn("flex items-center gap-3 px-4 py-3 transition-colors active:bg-fill", a.unread && "bg-accent/[0.06]")}
            >
              {a.from ? (
                <Avatar name={a.from.name} picture={a.from.picture} size={34} />
              ) : (
                <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-fill text-[16px]">{KIND_EMOJI[a.kind] ?? "·"}</span>
              )}
              <span className="min-w-0 flex-1 text-subhead">{a.text}</span>
              <span className="shrink-0 text-[11px] text-label3">{timeAgo(a.createdAt)}</span>
            </Link>
          ))}
        </div>
      )}
    </Sheet>
  );
}
