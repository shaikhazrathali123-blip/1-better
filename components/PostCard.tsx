"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { BadgeCheck, Copy, Ellipsis, Flame as FlameIcon, Lock, Users } from "lucide-react";
import { Avatar } from "./Avatar";
import { HabitIcon } from "./HabitIcon";
import { ReactionBar } from "./ReactionBar";
import { ReplyButton } from "./ReplyButton";
import { Sheet } from "./ui/Sheet";
import { PillButton } from "./ui/PillButton";
import { SegmentedControl } from "./ui/SegmentedControl";
import { useToast } from "./ui/Toast";
import { blockUser, deletePost, muteUser, reportTarget, updatePost } from "@/actions/feed";
import { listItem } from "@/lib/motion";
import { TRACKS, type Track } from "@/lib/presets";
import { challengeByKey } from "@/lib/challenges";
import { REPLIES } from "@/lib/replies";
import { timeAgo } from "@/lib/utils";
import type { FeedPost, PostVisibility } from "@/lib/types";

const BLUR =
  "data:image/svg+xml;base64," +
  (typeof btoa !== "undefined"
    ? btoa('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="10"><rect width="8" height="10" fill="#2C2C2E"/></svg>')
    : "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjEwIj48cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSIxMCIgZmlsbD0iIzJDMkMyRSIvPjwvc3ZnPg==");

function Body({ post }: { post: FeedPost }) {
  const p = post.payload as Record<string, string | number | boolean>;
  const track = (p.track as Track) ?? "glow";
  switch (post.type) {
    case "checkin":
      return (
        <div className="flex items-center gap-3 rounded-[16px] bg-fill p-3">
          <HabitIcon icon={String(p.icon ?? "Sparkles")} track={track} size={40} />
          <div className="min-w-0 flex-1">
            <div className="display truncate text-[18px] leading-tight">{String(p.habitTitle)}</div>
            <div className="truncate text-footnote text-label2">
              {p.isTwoMin ? `2-minute version · ${p.twoMinVersion}` : p.stackAnchor ? `After I ${p.stackAnchor}` : TRACKS[track].name}
            </div>
            {challengeByKey(String(p.challengeKey ?? "")) && (
              <div className="mt-1 truncate text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                Challenge · {challengeByKey(String(p.challengeKey))!.title}
              </div>
            )}
          </div>
        </div>
      );
    case "milestone":
      return (
        <div className="relative overflow-hidden rounded-[16px] p-5 text-white" style={{ background: "linear-gradient(135deg,#E2412B,#B7282E)" }}>
          <div className="display tabular text-hero-sm">{String(p.days)}</div>
          <div className="text-subhead font-bold">day streak. Not luck. Votes.</div>
          <FlameIcon className="absolute -right-3 -top-2 h-28 w-28 opacity-20" strokeWidth={1.5} />
        </div>
      );
    case "levelup":
      return (
        <div className="rounded-[16px] p-5 text-white" style={{ background: "linear-gradient(135deg,#7B5EA7,#D94A6A)" }}>
          <div className="text-caption font-bold uppercase tracking-[0.12em] text-white/70">Level up</div>
          <div className="display text-title2">Now a {String(p.levelName)}</div>
        </div>
      );
    case "comeback":
      return (
        <div className="rounded-[16px] bg-fill p-4">
          <div className="text-body font-bold">Came back after a miss 🫂</div>
          <div className="text-footnote text-label2">One miss is human. Coming back is the whole game.</div>
        </div>
      );
    case "curve":
      return (
        <div className="rounded-[16px] p-4 text-white" style={{ background: "linear-gradient(135deg,#7FA650,#2F8A7A)" }}>
          <div className="display tabular text-title1">{Number(p.multiplier).toFixed(2)}×</div>
          <div className="text-footnote font-bold text-white/80">Compounding after {String(p.days)} days</div>
        </div>
      );
  }
}

const verb: Record<FeedPost["type"], string> = {
  checkin: "cast a vote",
  milestone: "hit a milestone",
  levelup: "levelled up",
  comeback: "made a comeback",
  curve: "is compounding",
};

export function PostCard({
  post,
  onCopy,
  onRemoved,
}: {
  post: FeedPost;
  onCopy: (p: FeedPost) => void;
  onRemoved: (authorId: string | null, postId: string) => void;
}) {
  const [menu, setMenu] = useState(false);
  const [caption, setCaption] = useState(post.caption);
  const [visibility, setVisibility] = useState<PostVisibility>(post.visibility);
  const [pending, start] = useTransition();
  const toast = useToast();

  return (
    <motion.article variants={listItem} className="card p-4">
      <header className="flex items-center gap-3">
        <Link href={`/u/${post.author.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={post.author.name} picture={post.author.picture} size={40} />
          <div className="min-w-0">
            <div className="truncate text-subhead">
              <span className="display text-[16px]">{post.author.name}</span> <span className="text-label2">{verb[post.type]}</span>
            </div>
            <div className="flex items-center gap-1 text-footnote text-label2">
              <span className="truncate">{post.author.archetype}</span>
              <span>·</span>
              <span>{timeAgo(post.createdAt)}</span>
              {post.author.streak > 0 && (
                <span className="tabular ml-1 flex items-center gap-0.5 font-bold text-accent">
                  <FlameIcon className="h-3 w-3" strokeWidth={2.5} />
                  {post.author.streak}
                </span>
              )}
            </div>
          </div>
        </Link>
        {post.mine && post.visibility !== "public" && (
          <span className="text-label2" aria-label={post.visibility}>
            {post.visibility === "private" ? <Lock className="h-4 w-4" /> : <Users className="h-4 w-4" />}
          </span>
        )}
        <button onClick={() => setMenu(true)} aria-label="More" className="-mr-1 flex h-9 w-9 items-center justify-center rounded-full active:bg-fill">
          <Ellipsis className="h-5 w-5 text-label2" />
        </button>
      </header>

      {post.photoUrl && (
        <div className="relative mt-3 aspect-[4/5] overflow-hidden rounded-[16px] bg-fill">
          <Image src={post.photoUrl} alt={`Proof photo: ${String(post.payload.habitTitle ?? "habit")}`} fill sizes="(max-width: 480px) 100vw, 440px" className="object-cover" placeholder="blur" blurDataURL={BLUR} />
          {post.proven && (
            <span className="material absolute left-3 top-3 flex h-7 items-center gap-1 rounded-full px-2.5 text-caption font-bold">
              <BadgeCheck className="h-3.5 w-3.5 text-matcha" strokeWidth={2.5} /> Proven
            </span>
          )}
        </div>
      )}
      <div className="mt-3">
        <Body post={post} />
      </div>
      {post.caption && <p className="mt-3 text-body">{post.caption}</p>}
      {post.mine && !!post.replies?.length && (
        <ul className="mt-3 space-y-1 border-l border-accent/50 pl-3" aria-label="Replies, only you can see these">
          {post.replies.slice(0, 4).map((r) => (
            <li key={r.userId} className="truncate text-footnote">
              <Link href={`/u/${r.userId}`} className="font-bold">
                {r.name.split(" ")[0]}
              </Link>{" "}
              <span className="text-label2">“{REPLIES[r.kind]}”</span>
            </li>
          ))}
          {post.replies.length > 4 && <li className="text-footnote text-label3">and {post.replies.length - 4} more</li>}
        </ul>
      )}

      <footer className="mt-3 flex items-center justify-between gap-2">
        <ReactionBar postId={post.id} mine={post.mine} counts={post.counts} initial={post.myReactions} />
        <div className="flex items-center gap-2">
        {!post.mine && <ReplyButton postId={post.id} authorName={post.author.name} initial={post.myReply} />}
        {post.copyable && (
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => onCopy(post)}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[10px] font-bold uppercase tracking-[0.16em] shadow-[inset_0_0_0_1px_var(--hairline)]"
            aria-label="Copy this habit"
          >
            <Copy className="h-3.5 w-3.5" strokeWidth={2.5} /> Copy
          </motion.button>
        )}
        </div>
      </footer>

      <Sheet open={menu} onOpenChange={setMenu} title={post.mine ? "Your post" : post.author.name}>
        {post.mine ? (
          <div className="space-y-5">
            {post.type === "checkin" && (
              <div>
                <div className="mb-1.5 text-footnote font-bold uppercase text-label2">Caption</div>
                <input
                  value={caption}
                  maxLength={120}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="One line"
                  className="h-12 w-full bg-transparent px-0 text-[17px] outline-none shadow-[inset_0_-1px_0_var(--hairline)] transition-shadow placeholder:text-label3 focus:shadow-[inset_0_-2px_0_rgb(var(--accent))]"
                />
              </div>
            )}
            <div>
              <div className="mb-1.5 text-footnote font-bold uppercase text-label2">Who can see this</div>
              <SegmentedControl
                value={visibility}
                onChange={setVisibility}
                options={[
                  { value: "private", label: "Only me" },
                  { value: "followers", label: "Followers" },
                  { value: "public", label: "Everyone" },
                ]}
              />
            </div>
            <PillButton
              block
              loading={pending}
              onClick={() =>
                start(async () => {
                  const r = await updatePost({ postId: post.id, caption, visibility });
                  if (!r.ok) return toast(r.error ?? "Couldn't save.");
                  post.caption = caption;
                  post.visibility = visibility;
                  setMenu(false);
                  toast("Saved.");
                })
              }
            >
              Save
            </PillButton>
            <PillButton
              block
              variant="destructive"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await deletePost({ postId: post.id });
                  setMenu(false);
                  onRemoved(null, post.id);
                })
              }
            >
              Delete post
            </PillButton>
          </div>
        ) : (
          <div className="space-y-3">
            <PillButton
              block
              variant="secondary"
              onClick={() =>
                start(async () => {
                  await muteUser({ targetId: post.author.id });
                  setMenu(false);
                  onRemoved(post.author.id, post.id);
                  toast(`Muted ${post.author.name}. They won't know.`);
                })
              }
            >
              Mute {post.author.name}
            </PillButton>
            <PillButton
              block
              variant="secondary"
              onClick={() =>
                start(async () => {
                  await reportTarget({ targetType: "post", targetId: post.id, reason: "Reported from feed" });
                  setMenu(false);
                  toast("Thanks. We'll take a look.");
                })
              }
            >
              Report post
            </PillButton>
            <PillButton
              block
              variant="destructive"
              onClick={() =>
                start(async () => {
                  await blockUser({ targetId: post.author.id });
                  setMenu(false);
                  onRemoved(post.author.id, post.id);
                  toast(`Blocked ${post.author.name}.`);
                })
              }
            >
              Block {post.author.name}
            </PillButton>
          </div>
        )}
      </Sheet>
    </motion.article>
  );
}
