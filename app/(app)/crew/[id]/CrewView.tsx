"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Ellipsis } from "lucide-react";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { PillButton } from "@/components/ui/PillButton";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { Avatar } from "@/components/Avatar";
import { Flame, flameTier } from "@/components/Flame";
import { ProgressRing } from "@/components/ProgressRing";
import { InviteButton, SectionKicker, crewStatusLine } from "@/components/community/CrewParts";
import { leaveCrew, removeCrewMember, renameCrew, resetInvite, sendNudge } from "@/actions/community";
import { listContainer, listItem, springSoft } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { CrewSummary } from "@/lib/types";

export function CrewView({ crew }: { crew: CrewSummary }) {
  const router = useRouter();
  const toast = useToast();
  const [menu, setMenu] = useState(false);
  const [name, setName] = useState(crew.name);
  const [nudged, setNudged] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const total = crew.members.length;
  const all = total > 0 && crew.doneToday === total;

  return (
    <>
      <LargeTitle
        title={crew.name}
        eyebrow="Your crew"
        back="/feed"
        right={
          <button aria-label="Crew settings" onClick={() => setMenu(true)} className="flex h-9 w-9 items-center justify-center rounded-full active:bg-fill">
            <Ellipsis className="h-5 w-5" />
          </button>
        }
      />
      <div className="px-margin">
        {/* Hero: shared ring + crew streak */}
        <section className="flex items-center gap-6">
          <ProgressRing value={total ? crew.doneToday / total : 0} size={150} stroke={4} complete={all}>
            <motion.div animate={{ scale: all ? 1.08 : 1 }} transition={springSoft}>
              <Flame size={58} tier={flameTier(crew.streak, crew.embers ? "embers" : "alive")} golden={all} />
            </motion.div>
          </ProgressRing>
          <div>
            <div className="eyebrow">Crew streak</div>
            <div className="display tabular text-[72px] leading-none">{crew.streak}</div>
            <div className="mt-1 text-[12px] text-label2">Longest {crew.longest} · {crew.doneToday}/{total} today</div>
          </div>
        </section>
        <p className="display mt-5 text-[19px] leading-snug">{crewStatusLine(crew)}</p>
        <div className="mt-4 h-px bg-separator" />

        <SectionKicker index="01" label="Today" right={<span className="text-label3">{crew.doneToday}/{total}</span>} />
        <motion.div variants={listContainer} initial="hidden" animate="show" className="card overflow-hidden [&>*+*]:shadow-[inset_0_0.5px_0_var(--separator)]">
          {crew.members.map((m) => (
            <motion.div variants={listItem} key={m.id} className="flex min-h-[64px] items-center gap-3 px-4 py-3">
              <Link href={`/u/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <span className={cn(!m.doneToday && "opacity-55 grayscale")}>
                  <Avatar name={m.name} picture={m.picture} size={40} />
                </span>
                <span className="min-w-0">
                  <span className="display block truncate text-[17px]">
                    {m.isMe ? "You" : m.name}
                    {m.role === "owner" && <span className="ml-2 align-middle text-[9px] font-bold uppercase tracking-[0.2em] text-label3">Owner</span>}
                  </span>
                  <span className="block text-[12px] text-label2">{m.doneToday ? "Voted today" : "Not yet today"}</span>
                </span>
              </Link>
              {m.doneToday ? (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-matcha text-white">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
              ) : m.isMe ? (
                <PillButton size="sm" onClick={() => router.push("/today")}>
                  Vote
                </PillButton>
              ) : (
                <PillButton
                  size="sm"
                  variant="secondary"
                  disabled={nudged.has(m.id) || pending}
                  onClick={() =>
                    start(async () => {
                      const r = await sendNudge({ targetId: m.id, kind: "nudge" });
                      setNudged((s) => new Set([...s, m.id]));
                      toast(r.ok ? `Nudged ${m.name.split(" ")[0]} 👋` : r.error);
                    })
                  }
                >
                  {nudged.has(m.id) ? "Nudged" : "Nudge"}
                </PillButton>
              )}
            </motion.div>
          ))}
        </motion.div>
        <p className="mt-2.5 px-1 text-[12px] leading-relaxed text-label3">
          Your crew sees who voted, never what or how. One nudge per person per day.
        </p>

        <SectionKicker index="02" label="Grow the crew" right={<span className="text-label3">{crew.open} spots left</span>} />
        {crew.open > 0 ? (
          <div className="card p-5">
            <p className="text-subhead text-label2">
              {total < 3 ? `The crew streak starts at 3 people. Invite ${3 - total} more.` : "Anyone with the link can join until the crew is full."}
            </p>
            <div className="mt-4">
              <InviteButton code={crew.inviteCode} crewName={crew.name} />
            </div>
          </div>
        ) : (
          <div className="card p-5 text-subhead text-label2">Your crew is full. Eight is plenty.</div>
        )}
      </div>

      <Sheet open={menu} onOpenChange={setMenu} title={crew.name}>
        <div className="space-y-5">
          {crew.isOwner && (
            <>
              <div>
                <div className="mb-1.5 text-footnote font-bold uppercase text-label2">Name</div>
                <input
                  value={name}
                  maxLength={40}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 w-full bg-transparent px-0 text-[17px] outline-none shadow-[inset_0_-1px_0_var(--hairline)] focus:shadow-[inset_0_-2px_0_rgb(var(--accent))]"
                />
              </div>
              <PillButton
                block
                size="md"
                loading={pending}
                disabled={name.trim() === crew.name}
                onClick={() =>
                  start(async () => {
                    const r = await renameCrew({ crewId: crew.id, name });
                    if (!r.ok) return toast(r.error);
                    setMenu(false);
                    router.refresh();
                  })
                }
              >
                Save name
              </PillButton>
              <PillButton
                block
                size="md"
                variant="secondary"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    await resetInvite({ crewId: crew.id });
                    toast("New invite link made. The old one no longer works.");
                    router.refresh();
                  })
                }
              >
                Reset invite link
              </PillButton>
              {crew.members.filter((m) => !m.isMe).length > 0 && (
                <div>
                  <div className="mb-1.5 text-footnote font-bold uppercase text-label2">Members</div>
                  {crew.members
                    .filter((m) => !m.isMe)
                    .map((m) => (
                      <div key={m.id} className="flex items-center gap-3 py-2">
                        <Avatar name={m.name} picture={m.picture} size={32} />
                        <span className="flex-1 truncate">{m.name}</span>
                        <PillButton
                          size="sm"
                          variant="ghost"
                          disabled={pending}
                          onClick={() =>
                            start(async () => {
                              await removeCrewMember({ crewId: crew.id, userId: m.id });
                              toast(`Removed ${m.name.split(" ")[0]}.`);
                              router.refresh();
                            })
                          }
                        >
                          Remove
                        </PillButton>
                      </div>
                    ))}
                </div>
              )}
            </>
          )}
          <PillButton
            block
            size="md"
            variant="destructive"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await leaveCrew({ crewId: crew.id });
                setMenu(false);
                toast(`You left ${crew.name}.`);
                router.push("/feed");
              })
            }
          >
            Leave crew
          </PillButton>
        </div>
      </Sheet>
    </>
  );
}
