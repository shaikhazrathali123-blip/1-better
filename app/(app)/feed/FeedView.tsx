"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Bell, UserPlus } from "lucide-react";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { PostSkeleton } from "@/components/ui/Skeleton";
import { FeedList } from "@/components/FeedList";
import { Flame } from "@/components/Flame";
import { ActivitySheet, ChallengesSheet, Label, People } from "@/components/community/TogetherView";
import { FindFriendsSheet } from "@/components/community/FindFriends";
import { PillButton } from "@/components/ui/PillButton";
import { markActivityRead } from "@/actions/community";
import { springLarge } from "@/lib/motion";
import type { CommunityData } from "@/lib/types";

/**
 * Circle: one screen, one scroll. Your people at the top, then what they posted.
 * No tabs. Challenges and activity are one tap away, not stacked on the page.
 */
export function FeedView({ unlocked, community, followingCount }: { unlocked: boolean; community: CommunityData; followingCount: number }) {
  const [friendsOpen, setFriendsOpen] = useState(false);
  // Bumped after a follow change so the feed reloads when the sheet closes.
  const [feedVersion, setFeedVersion] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [challengesOpen, setChallengesOpen] = useState(false);
  const [unread, setUnread] = useState(() => community.activity.filter((a) => a.unread).length);

  const openActivity = () => {
    setActivityOpen(true);
    if (unread) {
      setUnread(0);
      void markActivityRead();
    }
  };

  return (
    <>
      <LargeTitle
        title="Circle"
        right={
          <div className="flex items-center">
            <button onClick={() => setFriendsOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-full text-label active:bg-fill" aria-label="Find friends">
              <UserPlus className="h-[22px] w-[22px]" strokeWidth={1.9} />
            </button>
            <button onClick={openActivity} className="relative flex h-9 w-9 items-center justify-center rounded-full text-label active:bg-fill" aria-label={unread ? `Activity, ${unread} new` : "Activity"}>
              <Bell className="h-[22px] w-[22px]" strokeWidth={1.9} />
              {unread > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
          </div>
        }
      />
      <div className="px-margin pb-6">
        <People data={community} onOpenChallenges={() => setChallengesOpen(true)} />

        {followingCount === 0 && (
          <div className="card mt-3 p-5">
            <div className="display text-[19px] leading-tight">Your feed is better with friends</div>
            <p className="mt-1.5 text-footnote text-label2">Follow people you know, or find people building habits near you.</p>
            <PillButton className="mt-4" block size="md" onClick={() => setFriendsOpen(true)}>
              <UserPlus className="h-4 w-4" strokeWidth={2.25} />
              Find friends
            </PillButton>
          </div>
        )}

        <Label>Feed</Label>
        {unlocked ? (
          <FeedList
            key={feedVersion}
            query="tab=following"
            empty={
              // Nobody followed yet: show the wider community instead of a dead end.
              <FeedList
                query="tab=discover"
                empty={
                  <div className="card flex flex-col items-center p-8 text-center">
                    <div className="display text-title2">Quiet right now</div>
                    <p className="mt-2 text-subhead text-label2">New votes land all day.</p>
                  </div>
                }
              />
            }
          />
        ) : (
          <Locked />
        )}
      </div>

      <FindFriendsSheet
        open={friendsOpen}
        onOpenChange={(o) => {
          setFriendsOpen(o);
          if (!o && dirty) {
            setDirty(false);
            setFeedVersion((v) => v + 1);
          }
        }}
        onChanged={() => setDirty(true)}
      />
      <ActivitySheet items={community.activity} open={activityOpen} onOpenChange={setActivityOpen} />
      <ChallengesSheet challenges={community.challenges} open={challengesOpen} onOpenChange={setChallengesOpen} />
    </>
  );
}

/** Frosted-glass locked state until you've cast today's vote. */
function Locked() {
  return (
    <div className="relative">
      <div className="space-y-gap" aria-hidden>
        {[0, 1].map((i) => (
          <PostSkeleton key={i} />
        ))}
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={springLarge}
        className="material hairline absolute inset-0 flex flex-col items-center justify-center rounded-card px-8 text-center"
      >
        <Flame size={52} />
        <h2 className="display mt-5 text-title2">Vote first, then the feed.</h2>
        <Link href="/today" className="mt-6 flex h-11 items-center rounded-[14px] bg-grad-brand px-6 text-[12px] font-bold uppercase tracking-[0.18em] text-[#FBF0E6] active:scale-95">
          Go to Today
        </Link>
      </motion.div>
    </div>
  );
}
