"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { actionUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { findVisiblePost } from "@/lib/social";
import { recordSocialEvent, retractSocialEvent } from "@/lib/notify";
import { REACTION_KINDS, REACTIONS } from "@/lib/reactions";
import { Post } from "@/models/Post";
import { Reaction } from "@/models/Reaction";
import { Reply } from "@/models/Reply";
import { SocialEvent } from "@/models/SocialEvent";
import { Report } from "@/models/Report";
import { Mute } from "@/models/Mute";
import { Block } from "@/models/Block";
import { Follow } from "@/models/Follow";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);

const ReactInput = z.object({ postId: objectId, kind: z.enum(REACTION_KINDS) });

export async function toggleReaction(input: z.input<typeof ReactInput>) {
  const user = await actionUser();
  const parsed = ReactInput.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  const post = await findVisiblePost(user.id, parsed.data.postId);
  if (!post) return { ok: false as const };
  const key = { postId: post._id, userId: new Types.ObjectId(user.id), kind: parsed.data.kind };
  const eventKey = `reaction:${post._id}:${user.id}:${parsed.data.kind}`;
  const removed = await Reaction.deleteOne(key);
  if (removed.deletedCount) {
    await retractSocialEvent(eventKey);
    return { ok: true as const, active: false };
  }
  await Reaction.updateOne(key, { $setOnInsert: { ...key, createdAt: new Date() } }, { upsert: true });
  // Goes to the owner's inbox and the evening digest, not an instant push.
  await recordSocialEvent({
    toId: post.userId,
    fromId: user.id,
    kind: "reaction",
    text: `${user.name.split(/\s+/)[0]} sent ${REACTIONS[parsed.data.kind].emoji}`,
    url: "/feed",
    key: eventKey,
    postId: post._id,
  });
  return { ok: true as const, active: true };
}

const UpdatePostInput = z.object({
  postId: objectId,
  caption: z.string().trim().max(120).optional(),
  visibility: z.enum(["private", "followers", "public"]).optional(),
});

export async function updatePost(input: z.input<typeof UpdatePostInput>) {
  const user = await actionUser();
  const parsed = UpdatePostInput.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Captions are one line, 120 characters max." };
  await connectDb();
  const { postId, ...patch } = parsed.data;
  const res = await Post.updateOne({ _id: postId, userId: new Types.ObjectId(user.id) }, { $set: patch });
  if (!res.matchedCount) return { ok: false as const, error: "Post not found." };
  revalidatePath("/feed");
  return { ok: true as const };
}

export async function deletePost(input: { postId: string }) {
  const user = await actionUser();
  const parsed = z.object({ postId: objectId }).safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  const res = await Post.deleteOne({ _id: parsed.data.postId, userId: new Types.ObjectId(user.id) });
  if (res.deletedCount) {
    const postId = new Types.ObjectId(parsed.data.postId);
    await Promise.all([Reaction.deleteMany({ postId }), Reply.deleteMany({ postId }), SocialEvent.deleteMany({ postId })]);
  }
  return { ok: !!res.deletedCount };
}

const ReportInput = z.object({
  targetType: z.enum(["post", "user"]),
  targetId: objectId,
  reason: z.string().trim().min(1).max(280),
});

export async function reportTarget(input: z.input<typeof ReportInput>) {
  const user = await actionUser();
  const parsed = ReportInput.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  await Report.create({ ...parsed.data, userId: new Types.ObjectId(user.id) });
  return { ok: true as const };
}

const TargetInput = z.object({ targetId: objectId });

export async function muteUser(input: { targetId: string }) {
  const user = await actionUser();
  const parsed = TargetInput.safeParse(input);
  if (!parsed.success || parsed.data.targetId === user.id) return { ok: false as const };
  await connectDb();
  const key = { userId: new Types.ObjectId(user.id), targetId: new Types.ObjectId(parsed.data.targetId) };
  await Mute.updateOne(key, { $setOnInsert: key }, { upsert: true });
  return { ok: true as const };
}

export async function unmuteUser(input: { targetId: string }) {
  const user = await actionUser();
  const parsed = TargetInput.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  await Mute.deleteOne({ userId: new Types.ObjectId(user.id), targetId: new Types.ObjectId(parsed.data.targetId) });
  return { ok: true as const };
}

/** Block: hides both ways and removes follows in both directions. */
export async function blockUser(input: { targetId: string }) {
  const user = await actionUser();
  const parsed = TargetInput.safeParse(input);
  if (!parsed.success || parsed.data.targetId === user.id) return { ok: false as const };
  await connectDb();
  const me = new Types.ObjectId(user.id);
  const them = new Types.ObjectId(parsed.data.targetId);
  await Block.updateOne({ userId: me, targetId: them }, { $setOnInsert: { userId: me, targetId: them } }, { upsert: true });
  await Follow.deleteMany({
    $or: [
      { followerId: me, followingId: them },
      { followerId: them, followingId: me },
    ],
  });
  revalidatePath("/feed");
  return { ok: true as const };
}

export async function unblockUser(input: { targetId: string }) {
  const user = await actionUser();
  const parsed = TargetInput.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  await Block.deleteOne({ userId: new Types.ObjectId(user.id), targetId: new Types.ObjectId(parsed.data.targetId) });
  revalidatePath("/you");
  return { ok: true as const };
}
