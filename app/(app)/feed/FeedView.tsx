"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { PostSkeleton } from "@/components/ui/Skeleton";
import { FeedList } from "@/components/FeedList";
import { Flame } from "@/components/Flame";
import { TogetherView } from "@/components/community/TogetherView";
import { springLarge } from "@/lib/motion";
import type { CommunityData } from "@/lib/types";

type Tab = "together" | "following" | "discover";

export function FeedView({ unlocked, community, initialTab }: { unlocked: boolean; community: CommunityData; initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const unread = community.activity.filter((a) => a.unread).length;

  return (
    <>
      <LargeTitle title="Circle" eyebrow="People who show up" />
      <div className="px-margin">
        <SegmentedControl
          className="mb-4"
          value={tab}
          onChange={setTab}
          options={[
            { value: "together", label: unread ? `Together · ${unread}` : "Together" },
            { value: "following", label: "Following" },
            { value: "discover", label: "Discover" },
          ]}
        />
        {tab === "together" ? (
          <TogetherView data={community} />
        ) : unlocked ? (
          <FeedList
            key={tab}
            query={`tab=${tab}`}
            empty={
              <div className="card flex flex-col items-center p-8 text-center">
                <div className="display text-title2">{tab === "following" ? "Your circle starts here" : "Quiet right now"}</div>
                <p className="mt-2 text-subhead text-label2">
                  {tab === "following" ? "Follow people from Discover, or start a crew in Together." : "Check back soon. New votes land all day."}
                </p>
              </div>
            }
          />
        ) : (
          <Locked />
        )}
      </div>
    </>
  );
}

/** Frosted-glass locked state until you've cast today's vote. */
function Locked() {
  return (
    <div className="relative">
      <div className="space-y-gap" aria-hidden>
        {[0, 1, 2].map((i) => (
          <PostSkeleton key={i} />
        ))}
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={springLarge}
        className="material hairline absolute inset-0 flex flex-col items-center justify-center rounded-card px-8 text-center"
      >
        <Flame size={64} />
        <div className="eyebrow mt-6">Locked until your first vote</div>
        <h2 className="display mt-2 text-title1">Cast today&apos;s vote first 🔥</h2>
        <p className="mt-3 max-w-[260px] text-subhead text-label2">Your progress first, then the world.</p>
        <Link href="/today" className="mt-7 flex h-11 items-center rounded-[14px] bg-grad-brand px-6 text-[12px] font-bold uppercase tracking-[0.18em] text-[#FBF0E6] active:scale-95">
          Go to Today
        </Link>
      </motion.div>
    </div>
  );
}
