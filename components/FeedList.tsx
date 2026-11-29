"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useSWRInfinite from "swr/infinite";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { PostCard } from "./PostCard";
import { CopyHabitSheet } from "./HabitSheets";
import { PostSkeleton } from "./ui/Skeleton";
import { listContainer, spring } from "@/lib/motion";
import { vibrate } from "@/lib/utils";
import type { FeedPage, FeedPost } from "@/lib/types";

const fetcher = async (url: string): Promise<FeedPage> => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};

const PULL_TRIGGER = 72;

/** Infinite, cursor-paginated feed with skeletons and pull-to-refresh. */
export function FeedList({ query, empty }: { query: string; empty: React.ReactNode }) {
  const getKey = (index: number, prev: FeedPage | null) => {
    if (prev && !prev.nextCursor) return null;
    const cursor = index === 0 ? "" : `&cursor=${encodeURIComponent(prev!.nextCursor!)}`;
    return `/api/feed?${query}${cursor}`;
  };
  const { data, size, setSize, isLoading, isValidating, mutate, error } = useSWRInfinite(getKey, fetcher, {
    revalidateFirstPage: false,
    revalidateOnFocus: false,
  });
  const [removed, setRemoved] = useState<{ authors: Set<string>; posts: Set<string> }>({ authors: new Set(), posts: new Set() });
  const [copying, setCopying] = useState<FeedPost | null>(null);

  const posts = (data ?? [])
    .flatMap((p) => p.posts)
    .filter((p) => !removed.posts.has(p.id) && !removed.authors.has(p.author.id));
  const hasMore = !!data?.[data.length - 1]?.nextCursor;
  const loadingMore = isValidating && size > (data?.length ?? 0);

  // Infinite scroll sentinel.
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isValidating) void setSize((s) => s + 1);
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, isValidating, setSize]);

  // Pull to refresh (touch), with rubber-banding.
  const pull = useMotionValue(0);
  const spinnerOpacity = useTransform(pull, [0, PULL_TRIGGER], [0, 1]);
  const spinnerRotate = useTransform(pull, [0, PULL_TRIGGER * 2], [0, 360]);
  const startY = useRef<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    vibrate(8);
    await mutate();
    setRefreshing(false);
    animate(pull, 0, spring);
  }, [mutate, pull]);

  return (
    <div
      onTouchStart={(e) => {
        startY.current = window.scrollY <= 0 ? e.touches[0]!.clientY : null;
      }}
      onTouchMove={(e) => {
        if (startY.current === null || refreshing) return;
        const dy = e.touches[0]!.clientY - startY.current;
        pull.set(dy > 0 ? Math.min(140, dy * 0.45) : 0);
      }}
      onTouchEnd={() => {
        if (startY.current === null) return;
        startY.current = null;
        if (pull.get() >= PULL_TRIGGER) {
          animate(pull, PULL_TRIGGER * 0.75, spring);
          void refresh();
        } else animate(pull, 0, spring);
      }}
    >
      <motion.div className="flex h-0 items-start justify-center overflow-visible" style={{ opacity: spinnerOpacity }}>
        <motion.span style={{ rotate: refreshing ? undefined : spinnerRotate }} className={refreshing ? "mt-2 animate-spin" : "mt-2"}>
          <RefreshCw className="h-5 w-5 text-label2" />
        </motion.span>
      </motion.div>
      <motion.div style={{ y: pull }}>
        {isLoading ? (
          <div className="space-y-gap">
            {[0, 1, 2].map((i) => (
              <PostSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="card p-6 text-center text-subhead text-label2">
            Couldn&apos;t load the feed.{" "}
            <button className="font-bold text-accent" onClick={() => mutate()}>
              Try again
            </button>
          </div>
        ) : posts.length === 0 ? (
          empty
        ) : (
          <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-gap">
            {posts.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                onCopy={setCopying}
                onRemoved={(authorId, postId) =>
                  setRemoved((r) => ({
                    authors: authorId ? new Set([...r.authors, authorId]) : r.authors,
                    posts: new Set([...r.posts, postId]),
                  }))
                }
              />
            ))}
          </motion.div>
        )}
        <div ref={sentinel} className="h-px" />
        {loadingMore && (
          <div className="mt-gap">
            <PostSkeleton />
          </div>
        )}
        {!hasMore && posts.length > 0 && <p className="py-8 text-center text-footnote text-label2">You&apos;re all caught up.</p>}
      </motion.div>
      <CopyHabitSheet post={copying} onOpenChange={(o) => !o && setCopying(null)} />
    </div>
  );
}
