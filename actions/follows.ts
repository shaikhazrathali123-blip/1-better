"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { actionUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { isBlockedBetween } from "@/lib/social";
import { Follow } from "@/models/Follow";
import { User, type IUser } from "@/models/User";

const TargetInput = z.object({ targetId: z.string().regex(/^[a-f0-9]{24}$/i) });

/** Follow; private accounts need approval (status "pending"). */
export async function followUser(input: { targetId: string }) {
  const user = await actionUser();
  const parsed = TargetInput.safeParse(input);
  if (!parsed.success || parsed.data.targetId === user.id) return { ok: false as const };
  await connectDb();
  const target = await User.findById(parsed.data.targetId, { isPrivate: 1 }).lean<IUser>();
  if (!target || (await isBlockedBetween(user.id, parsed.data.targetId))) return { ok: false as const };
  const status = target.isPrivate ? "pending" : "accepted";
  const key = { followerId: new Types.ObjectId(user.id), followingId: target._id };
  await Follow.updateOne(key, { $setOnInsert: { ...key, status, createdAt: new Date() } }, { upsert: true });
  revalidatePath(`/u/${parsed.data.targetId}`);
  return { ok: true as const, status };
}

export async function unfollowUser(input: { targetId: string }) {
  const user = await actionUser();
  const parsed = TargetInput.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  await Follow.deleteOne({ followerId: new Types.ObjectId(user.id), followingId: new Types.ObjectId(parsed.data.targetId) });
  revalidatePath(`/u/${parsed.data.targetId}`);
  return { ok: true as const };
}

/** Approve or decline a pending request to follow me. */
export async function respondToFollow(input: { targetId: string; accept: boolean }) {
  const user = await actionUser();
  const parsed = TargetInput.extend({ accept: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  const key = { followerId: new Types.ObjectId(parsed.data.targetId), followingId: new Types.ObjectId(user.id), status: "pending" as const };
  if (parsed.data.accept) await Follow.updateOne(key, { $set: { status: "accepted" } });
  else await Follow.deleteOne(key);
  revalidatePath("/you");
  return { ok: true as const };
}
