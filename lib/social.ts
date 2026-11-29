import { Types } from "mongoose";
import { Block } from "@/models/Block";
import { Follow } from "@/models/Follow";
import { Mute } from "@/models/Mute";
import { Post } from "@/models/Post";
import { User, type IUser } from "@/models/User";

export const oid = (id: string | Types.ObjectId) => (typeof id === "string" ? new Types.ObjectId(id) : id);
export const isObjectId = (id: unknown): id is string => typeof id === "string" && Types.ObjectId.isValid(id) && /^[a-f0-9]{24}$/i.test(id);

/** Users the viewer must not see: blocked either way, plus muted. */
export async function hiddenUserIds(viewerId: string): Promise<Types.ObjectId[]> {
  const v = oid(viewerId);
  const [blocks, blockedBy, mutes] = await Promise.all([
    Block.find({ userId: v }, { targetId: 1 }).lean(),
    Block.find({ targetId: v }, { userId: 1 }).lean(),
    Mute.find({ userId: v }, { targetId: 1 }).lean(),
  ]);
  return [...blocks.map((b) => b.targetId), ...blockedBy.map((b) => b.userId), ...mutes.map((m) => m.targetId)];
}

export async function isBlockedBetween(a: string, b: string): Promise<boolean> {
  const n = await Block.countDocuments({
    $or: [
      { userId: oid(a), targetId: oid(b) },
      { userId: oid(b), targetId: oid(a) },
    ],
  });
  return n > 0;
}

export async function followingIds(viewerId: string): Promise<Types.ObjectId[]> {
  const rows = await Follow.find({ followerId: oid(viewerId), status: "accepted" }, { followingId: 1 }).lean();
  return rows.map((r) => r.followingId);
}

export type Relationship = "self" | "none" | "pending" | "following";

export async function relationship(viewerId: string, targetId: string): Promise<Relationship> {
  if (viewerId === targetId) return "self";
  const f = await Follow.findOne({ followerId: oid(viewerId), followingId: oid(targetId) }, { status: 1 }).lean();
  if (!f) return "none";
  return f.status === "accepted" ? "following" : "pending";
}

/** Can `viewer` see a post with `visibility` by an author? */
export function canSeePost(opts: {
  isSelf: boolean;
  visibility: "private" | "followers" | "public";
  authorPrivate: boolean;
  follows: boolean;
  blocked: boolean;
}): boolean {
  if (opts.isSelf) return true;
  if (opts.blocked || opts.visibility === "private") return false;
  if (opts.visibility === "followers") return opts.follows;
  return opts.authorPrivate ? opts.follows : true;
}

/** A post the viewer is allowed to see, or null. */
export async function findVisiblePost(viewerId: string, postId: string) {
  const post = await Post.findById(postId).lean();
  if (!post) return null;
  const authorId = post.userId.toString();
  const author = await User.findById(authorId, { isPrivate: 1 }).lean<IUser>();
  const ok = canSeePost({
    isSelf: authorId === viewerId,
    visibility: post.visibility,
    authorPrivate: !!author?.isPrivate,
    follows: (await relationship(viewerId, authorId)) === "following",
    blocked: await isBlockedBetween(viewerId, authorId),
  });
  return ok ? post : null;
}
