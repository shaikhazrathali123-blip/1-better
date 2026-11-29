"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { z } from "zod";
import { actionUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { safeTz } from "@/lib/dates";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/cookies";
import { User } from "@/models/User";
import { Session } from "@/models/Session";
import { Habit } from "@/models/Habit";
import { Checkin } from "@/models/Checkin";
import { Streak } from "@/models/Streak";
import { Badge } from "@/models/Badge";
import { Post } from "@/models/Post";
import { Reaction } from "@/models/Reaction";
import { Follow } from "@/models/Follow";
import { Block } from "@/models/Block";
import { Mute } from "@/models/Mute";
import { Report } from "@/models/Report";
import { PushSubscriptionModel } from "@/models/PushSubscription";
import { DailyProof } from "@/models/DailyProof";
import { Wrapped } from "@/models/Wrapped";

const ProfileInput = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  bio: z.string().trim().max(160).optional(),
  identity: z.string().trim().min(3).max(120).optional(),
});

export async function updateProfile(input: z.input<typeof ProfileInput>) {
  const user = await actionUser();
  const parsed = ProfileInput.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Check your details." };
  await connectDb();
  await User.updateOne({ _id: new Types.ObjectId(user.id) }, { $set: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

const SettingsInput = z.object({
  isPrivate: z.boolean().optional(),
  soundOn: z.boolean().optional(),
  theme: z.enum(["system", "dark", "light"]).optional(),
  timezone: z.string().max(64).optional(),
});

export async function updateSettings(input: z.input<typeof SettingsInput>) {
  const user = await actionUser();
  const parsed = SettingsInput.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  const patch = { ...parsed.data };
  if (patch.timezone) patch.timezone = safeTz(patch.timezone);
  const userId = new Types.ObjectId(user.id);
  await User.updateOne({ _id: userId }, { $set: patch });
  // Going public auto-approves anyone waiting.
  if (patch.isPrivate === false) await Follow.updateMany({ followingId: userId, status: "pending" }, { $set: { status: "accepted" } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

/** Permanently delete the account and everything attached to it. */
export async function deleteAccount(input: { confirm: string }) {
  const user = await actionUser();
  if (input?.confirm !== "DELETE") return { ok: false as const };
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const postIds = await Post.find({ userId }).distinct("_id");
  await Promise.all([
    Reaction.deleteMany({ $or: [{ userId }, { postId: { $in: postIds } }] }),
    Post.deleteMany({ userId }),
    Habit.deleteMany({ userId }),
    Checkin.deleteMany({ userId }),
    Streak.deleteMany({ userId }),
    Badge.deleteMany({ userId }),
    Follow.deleteMany({ $or: [{ followerId: userId }, { followingId: userId }] }),
    Block.deleteMany({ $or: [{ userId }, { targetId: userId }] }),
    Mute.deleteMany({ $or: [{ userId }, { targetId: userId }] }),
    Report.deleteMany({ userId }),
    PushSubscriptionModel.deleteMany({ userId }),
    DailyProof.deleteMany({ userId }),
    Wrapped.deleteMany({ userId }),
    Session.deleteMany({ userId }),
  ]);
  await User.deleteOne({ _id: userId });
  (await cookies()).set(SESSION_COOKIE, "", sessionCookieOptions(0));
  redirect("/login");
}
