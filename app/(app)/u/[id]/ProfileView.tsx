"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Ellipsis, Lock } from "lucide-react";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { PillButton } from "@/components/ui/PillButton";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { Avatar } from "@/components/Avatar";
import { IdentityCard, type IdentityCardProps } from "@/components/IdentityCard";
import { BadgeGrid } from "@/components/BadgeGrid";
import { FeedList } from "@/components/FeedList";
import { followUser, unfollowUser } from "@/actions/follows";
import { blockUser, muteUser, reportTarget, unblockUser, unmuteUser } from "@/actions/feed";
import { sendNudge } from "@/actions/community";
import { springLarge } from "@/lib/motion";
import type { StreakSnapshot } from "@/lib/streaks";
import type { Relationship } from "@/lib/social";

export function ProfileView({
  profile,
  self,
  relationship,
  muted,
  blocked,
  canSeeDetails,
  support,
  streak,
  badges,
  card,
}: {
  profile: { id: string; name: string; picture: string | null; bio: string; isPrivate: boolean; statement: string };
  self: boolean;
  relationship: Relationship;
  muted: boolean;
  blocked: boolean;
  canSeeDetails: boolean;
  /** Present when the viewer is close enough to nudge (crew mate, partner, or following). */
  support: { votedToday: boolean; embers: boolean } | null;
  streak: StreakSnapshot;
  badges: Array<{ kind: string; earnedAt: string }>;
  card: Omit<IdentityCardProps, "layoutId">;
}) {
  const router = useRouter();
  const toast = useToast();
  const [rel, setRel] = useState(relationship);
  const [menu, setMenu] = useState(false);
  const [pending, start] = useTransition();
  const [sent, setSent] = useState({ nudge: false, hug: false });
  const first = profile.name.split(" ")[0] ?? profile.name;

  const followLabel = rel === "following" ? "Following" : rel === "pending" ? "Requested" : "Follow";

  return (
    <>
      <LargeTitle
        title={profile.name}
        back
        right={
          !self && (
            <button aria-label="More" onClick={() => setMenu(true)} className="flex h-9 w-9 items-center justify-center rounded-full active:bg-fill">
              <Ellipsis className="h-5 w-5" />
            </button>
          )
        }
      />
      <div className="px-margin">
        <div className="flex items-end gap-5">
          <div className="relative">
            <div aria-hidden className="absolute -inset-[4px] rounded-full bg-[conic-gradient(from_200deg,#E8B04B,#B7282E,#E2412B,#E8B04B)] opacity-70" />
            <div className="relative rounded-full bg-bg p-[3px]">
              <Avatar name={profile.name} picture={profile.picture} size={76} />
            </div>
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <div className="eyebrow !text-[10px]">{card.levelName} · {card.archetype.replace(/^The /, "")}</div>
            {profile.isPrivate && <div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-label3">Private</div>}
          </div>
        </div>
        {profile.bio && <p className="display mt-5 border-l border-accent/60 pl-4 text-[17px] leading-snug text-label2">{profile.bio}</p>}
        <div className="mt-6 grid grid-cols-3 divide-x divide-[var(--separator)] border-y border-[var(--separator)]">
          {[
            { v: streak.current, l: "Streak" },
            { v: streak.longest, l: "Longest" },
            { v: streak.totalDays, l: "Days" },
          ].map((x) => (
            <div key={x.l} className="px-3 py-4 first:pl-0">
              <div className="flex items-baseline justify-between">
                <span className="display tabular text-[30px] leading-none">{x.v}</span>
              </div>
              <div className="eyebrow mt-2 !text-[9px] !tracking-[0.2em]">{x.l}</div>
            </div>
          ))}
        </div>

        {!self && !blocked && (
          <PillButton
            className="mt-5"
            block
            size="md"
            variant={rel === "none" ? "primary" : "secondary"}
            loading={pending}
            onClick={() =>
              start(async () => {
                if (rel === "none") {
                  const r = await followUser({ targetId: profile.id });
                  if (r.ok) {
                    setRel(r.status === "accepted" ? "following" : "pending");
                    if (r.status === "pending") toast("Request sent.");
                  }
                } else {
                  await unfollowUser({ targetId: profile.id });
                  setRel("none");
                }
                router.refresh();
              })
            }
          >
            {followLabel}
          </PillButton>
        )}

        {support && !blocked && (support.embers || !support.votedToday) && (
          <div className="mt-3 flex gap-3">
            {support.embers && (
              <PillButton
                className="flex-1"
                size="md"
                variant={sent.hug ? "secondary" : "primary"}
                disabled={sent.hug || pending}
                onClick={() =>
                  start(async () => {
                    const r = await sendNudge({ targetId: profile.id, kind: "hug" });
                    setSent((s) => ({ ...s, hug: true }));
                    toast(r.ok ? `Sent. ${first} will feel that.` : r.error);
                  })
                }
              >
                {sent.hug ? "🫂 Sent" : "Send a 🫂"}
              </PillButton>
            )}
            {!support.votedToday && (
              <PillButton
                className="flex-1"
                size="md"
                variant="secondary"
                disabled={sent.nudge || pending}
                onClick={() =>
                  start(async () => {
                    const r = await sendNudge({ targetId: profile.id, kind: "nudge" });
                    setSent((s) => ({ ...s, nudge: true }));
                    toast(r.ok ? `Nudged ${first} 👋` : r.error);
                  })
                }
              >
                {sent.nudge ? "Nudged" : "Nudge 👋"}
              </PillButton>
            )}
          </div>
        )}
        {support?.embers && (
          <p className="mt-2 text-center text-[12px] text-label3">{first} missed yesterday. One more miss resets their streak.</p>
        )}

        {blocked ? (
          <div className="card mt-8 p-6 text-center">
            <div className="text-body font-bold">You blocked {profile.name}</div>
            <PillButton
              className="mt-4"
              size="md"
              variant="secondary"
              onClick={() =>
                start(async () => {
                  await unblockUser({ targetId: profile.id });
                  router.refresh();
                })
              }
            >
              Unblock
            </PillButton>
          </div>
        ) : !canSeeDetails ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={springLarge} className="card mt-8 flex flex-col items-center p-8 text-center">
            <Lock className="h-8 w-8 text-label2" />
            <div className="mt-3 text-body font-bold">This account is private</div>
            <p className="mt-1 text-subhead text-label2">Follow to see their identity card, badges and votes.</p>
          </motion.div>
        ) : (
          <>
            <div className="mx-auto mt-8 w-[72%]">
              <IdentityCard {...card} />
            </div>
            <h2 className="mb-4 mt-10 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-label2"><span className="display text-[13px] tracking-normal text-accent">01</span>Badges<span className="h-px flex-1 bg-separator" /></h2>
            <BadgeGrid earned={badges} />
            <h2 className="mb-4 mt-10 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-label2"><span className="display text-[13px] tracking-normal text-accent">02</span>Shared votes<span className="h-px flex-1 bg-separator" /></h2>
            <FeedList
              query={`tab=profile&author=${profile.id}`}
              empty={<div className="card p-6 text-center text-subhead text-label2">Nothing shared yet.</div>}
            />
          </>
        )}
      </div>

      <Sheet open={menu} onOpenChange={setMenu} title={profile.name}>
        <div className="space-y-3">
          <PillButton
            block
            variant="secondary"
            onClick={() =>
              start(async () => {
                if (muted) await unmuteUser({ targetId: profile.id });
                else await muteUser({ targetId: profile.id });
                setMenu(false);
                toast(muted ? "Unmuted." : "Muted. They won't know.");
                router.refresh();
              })
            }
          >
            {muted ? "Unmute" : "Mute"}
          </PillButton>
          <PillButton
            block
            variant="secondary"
            onClick={() =>
              start(async () => {
                await reportTarget({ targetType: "user", targetId: profile.id, reason: "Reported from profile" });
                setMenu(false);
                toast("Thanks. We'll take a look.");
              })
            }
          >
            Report
          </PillButton>
          {!blocked && (
            <PillButton
              block
              variant="destructive"
              onClick={() =>
                start(async () => {
                  await blockUser({ targetId: profile.id });
                  setMenu(false);
                  setRel("none");
                  router.refresh();
                })
              }
            >
              Block
            </PillButton>
          )}
        </div>
      </Sheet>
    </>
  );
}
