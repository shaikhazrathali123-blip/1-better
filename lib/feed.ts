import { Types } from "mongoose";
import { Post, type IPost } from "@/models/Post";
import { User, type IUser } from "@/models/User";
import { Reaction } from "@/models/Reaction";
import { Reply } from "@/models/Reply";
import { Streak } from "@/models/Streak";
import { archetypeFor } from "./identity";
import { canSeePost, followingIds, hiddenUserIds, isBlockedBetween, oid, relationship } from "./social";
import type { FeedPage, FeedPost } from "./types";
import type { ReactionKind } from "./reactions";
import type { ReplyKind } from "./replies";

const PAGE_SIZE = 12;

export function encodeCursor(p: { createdAt: Date; _id: Types.ObjectId }): string {
  return Buffer.from(`${p.createdAt.toISOString()}|${p._id.toString()}`).toString("base64url");
}

function decodeCursor(cursor: string | null | undefined) {
  if (!cursor) return null;
  try {
    const [iso, id] = Buffer.from(cursor, "base64url").toString().split("|");
    const date = new Date(iso!);
    if (Number.isNaN(date.getTime()) || !Types.ObjectId.isValid(id!)) return null;
    return { createdAt: date, _id: new Types.ObjectId(id) };
  } catch {
    return null;
  }
}

function cursorFilter(cursor: ReturnType<typeof decodeCursor>) {
  if (!cursor) return {};
  return {
    $or: [{ createdAt: { $lt: cursor.createdAt } }, { createdAt: cursor.createdAt, _id: { $lt: cursor._id } }],
  };
}

/** Serialise posts with authors, my reactions, and owner-only counts. */
async function hydrate(viewerId: string, posts: IPost[]): Promise<FeedPost[]> {
  if (!posts.length) return [];
  const authorIds = [...new Set(posts.map((p) => p.userId.toString()))].map(oid);
  const postIds = posts.map((p) => p._id);
  const ownPostIds = posts.filter((p) => p.userId.toString() === viewerId).map((p) => p._id);
  const [authors, streaks, mine, ownCounts, myReplies, ownReplies] = await Promise.all([
    User.find({ _id: { $in: authorIds } }, { name: 1, picture: 1, identity: 1 }).lean<IUser[]>(),
    Streak.find({ userId: { $in: authorIds } }, { userId: 1, current: 1 }).lean(),
    Reaction.find({ postId: { $in: postIds }, userId: oid(viewerId) }, { postId: 1, kind: 1 }).lean(),
    Reaction.aggregate<{ _id: { postId: Types.ObjectId; kind: ReactionKind }; n: number }>([
      { $match: { postId: { $in: posts.filter((p) => p.userId.toString() === viewerId).map((p) => p._id) } } },
      { $group: { _id: { postId: "$postId", kind: "$kind" }, n: { $sum: 1 } } },
    ]),
    Reply.find({ postId: { $in: postIds }, userId: oid(viewerId) }, { postId: 1, kind: 1 }).lean(),
    Reply.find({ postId: { $in: ownPostIds } }, { postId: 1, kind: 1, userId: 1 }).sort({ createdAt: -1 }).lean(),
  ]);
  const replierIds = [...new Set(ownReplies.map((r) => r.userId.toString()))].map(oid);
  const repliers = replierIds.length ? await User.find({ _id: { $in: replierIds } }, { name: 1 }).lean<IUser[]>() : [];
  const replierName = new Map(repliers.map((u) => [u._id.toString(), u.name]));
  const myReplyMap = new Map(myReplies.map((r) => [r.postId.toString(), r.kind]));
  const ownReplyMap = new Map<string, Array<{ kind: ReplyKind; name: string; userId: string }>>();
  for (const r of ownReplies) {
    const k = r.postId.toString();
    const name = replierName.get(r.userId.toString());
    if (!name) continue;
    ownReplyMap.set(k, [...(ownReplyMap.get(k) ?? []), { kind: r.kind, name, userId: r.userId.toString() }]);
  }
  const authorMap = new Map(authors.map((a) => [a._id.toString(), a]));
  const streakMap = new Map(streaks.map((s) => [s.userId.toString(), s.current]));
  const myMap = new Map<string, ReactionKind[]>();
  for (const r of mine) {
    const k = r.postId.toString();
    myMap.set(k, [...(myMap.get(k) ?? []), r.kind]);
  }
  const countMap = new Map<string, Partial<Record<ReactionKind, number>>>();
  for (const c of ownCounts) {
    const k = c._id.postId.toString();
    countMap.set(k, { ...(countMap.get(k) ?? {}), [c._id.kind]: c.n });
  }

  return posts.flatMap((p) => {
    const a = authorMap.get(p.userId.toString());
    if (!a) return [];
    const isMine = p.userId.toString() === viewerId;
    const payload = (p.payload ?? {}) as Record<string, unknown>;
    return [
      {
        id: p._id.toString(),
        type: p.type,
        payload,
        photoUrl: p.photoUrl,
        caption: p.caption ?? "",
        visibility: p.visibility,
        proven: payload.proven === true,
        createdAt: p.createdAt.toISOString(),
        author: {
          id: a._id.toString(),
          name: a.name,
          picture: a.picture,
          archetype: archetypeFor(a.identity),
          streak: streakMap.get(a._id.toString()) ?? 0,
        },
        mine: isMine,
        myReactions: myMap.get(p._id.toString()) ?? [],
        counts: isMine ? (countMap.get(p._id.toString()) ?? {}) : undefined,
        copyable: !isMine && p.type === "checkin" && typeof payload.habitTitle === "string",
        myReply: isMine ? null : (myReplyMap.get(p._id.toString()) ?? null),
        replies: isMine ? (ownReplyMap.get(p._id.toString()) ?? []) : undefined,
      } satisfies FeedPost,
    ];
  });
}

/**
 * Rank Discover by recency + the poster's consistency (never looks):
 * within a recency page, each streak day is worth 10 minutes of freshness,
 * capped at 60 days. Pagination stays on (createdAt, _id).
 */
function rankDiscover(posts: FeedPost[]): FeedPost[] {
  const score = (p: FeedPost) => Date.parse(p.createdAt) + Math.min(p.author.streak, 60) * 10 * 60_000;
  return [...posts].sort((a, b) => score(b) - score(a));
}

export async function getFeedPage(opts: {
  viewerId: string;
  tab: "following" | "discover";
  cursor?: string | null;
}): Promise<FeedPage> {
  const { viewerId, tab } = opts;
  const me = oid(viewerId);
  const cursor = decodeCursor(opts.cursor);
  const hidden = await hiddenUserIds(viewerId);
  const following = await followingIds(viewerId);

  let filter: Record<string, unknown>;
  if (tab === "following") {
    const visibleFollowing = following.filter((id) => !hidden.some((h) => h.equals(id)));
    filter = {
      $and: [
        {
          $or: [
            { userId: me, visibility: { $in: ["followers", "public"] } },
            { userId: { $in: visibleFollowing }, visibility: { $in: ["followers", "public"] } },
          ],
        },
        cursorFilter(cursor),
      ],
    };
  } else {
    // Private accounts only reach people who follow them.
    const privateIds = await User.find({ isPrivate: true, _id: { $nin: following } }).distinct("_id");
    filter = {
      $and: [
        { visibility: "public", userId: { $nin: [me, ...hidden, ...privateIds] } },
        cursorFilter(cursor),
      ],
    };
  }

  const raw = await Post.find(filter).sort({ createdAt: -1, _id: -1 }).limit(PAGE_SIZE + 1).lean<IPost[]>();
  const hasMore = raw.length > PAGE_SIZE;
  const page = raw.slice(0, PAGE_SIZE);
  let posts = await hydrate(viewerId, page);
  if (tab === "discover") posts = rankDiscover(posts);
  return { posts, nextCursor: hasMore ? encodeCursor(page[page.length - 1]!) : null };
}

/** Posts on a profile, filtered by what the viewer may see. */
export async function getProfilePosts(viewerId: string, authorId: string, cursor?: string | null): Promise<FeedPage> {
  const isSelf = viewerId === authorId;
  if (!isSelf && (await isBlockedBetween(viewerId, authorId))) return { posts: [], nextCursor: null };
  const author = await User.findById(authorId, { isPrivate: 1 }).lean<IUser>();
  if (!author) return { posts: [], nextCursor: null };
  const rel = await relationship(viewerId, authorId);
  const follows = rel === "following";

  type Vis = "private" | "followers" | "public";
  const allowed: Vis[] = isSelf
    ? ["private", "followers", "public"]
    : (["public", "followers"] as Vis[]).filter((v) =>
        canSeePost({ isSelf, visibility: v, authorPrivate: author.isPrivate, follows, blocked: false }),
      );
  if (!allowed.length) return { posts: [], nextCursor: null };

  const c = decodeCursor(cursor);
  const raw = await Post.find({ $and: [{ userId: oid(authorId), visibility: { $in: allowed } }, cursorFilter(c)] })
    .sort({ createdAt: -1, _id: -1 })
    .limit(PAGE_SIZE + 1)
    .lean<IPost[]>();
  const hasMore = raw.length > PAGE_SIZE;
  const page = raw.slice(0, PAGE_SIZE);
  return { posts: await hydrate(viewerId, page), nextCursor: hasMore ? encodeCursor(page[page.length - 1]!) : null };
}
