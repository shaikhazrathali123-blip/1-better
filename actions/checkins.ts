"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { actionUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { performCheckIn } from "@/lib/checkin-core";
import { awardBadge, revokeBadges } from "@/lib/badges";
import { recomputeStreak } from "@/lib/streaks";
import { levelFor } from "@/lib/identity";
import { todayIn } from "@/lib/dates";
import { Checkin } from "@/models/Checkin";
import { Post } from "@/models/Post";
import { Reaction } from "@/models/Reaction";
import { Reply } from "@/models/Reply";
import { SocialEvent } from "@/models/SocialEvent";
import { User } from "@/models/User";
import { DailyProof } from "@/models/DailyProof";
import type { ActionError, CheckinResult } from "@/lib/types";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);

const CheckInInput = z.object({ habitId: objectId, isTwoMin: z.boolean().default(false) });

export async function checkIn(input: z.input<typeof CheckInInput>): Promise<CheckinResult | ActionError> {
  const user = await actionUser();
  const parsed = CheckInInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  await connectDb();
  const res = await performCheckIn(user, parsed.data.habitId, parsed.data.isTwoMin);
  revalidatePath("/today");
  return res;
}

const UNDO_WINDOW_MS = 30_000; // UI offers 5s; server allows slack for slow networks

export async function undoCheckIn(input: { checkinId: string }): Promise<{ ok: boolean; error?: string }> {
  const user = await actionUser();
  const parsed = z.object({ checkinId: objectId }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const c = await Checkin.findOne({ _id: parsed.data.checkinId, userId }).lean();
  if (!c) return { ok: false, error: "Check-in not found." };
  if (Date.now() - c.createdAt.getTime() > UNDO_WINDOW_MS) return { ok: false, error: "Too late to undo." };

  const postIds = await Post.find({ checkinId: c._id }).distinct("_id");
  await Promise.all([
    Reaction.deleteMany({ postId: { $in: postIds } }),
    Reply.deleteMany({ postId: { $in: postIds } }),
    SocialEvent.deleteMany({ postId: { $in: postIds } }),
    Post.deleteMany({ _id: { $in: postIds } }),
    revokeBadges(userId, c.awarded ?? []),
    Checkin.deleteOne({ _id: c._id }),
  ]);
  const snap = await recomputeStreak(userId, user.timezone);
  await User.updateOne({ _id: userId }, { $set: { identityLevel: levelFor(snap.totalDays) } });
  revalidatePath("/today");
  return { ok: true };
}

const PROOF_GRACE_MS = 90_000; // time to compress + upload after the 2-minute window

const ProofInput = z.object({
  habitId: objectId,
  photoUrl: z.string().url().max(500),
  caption: z.string().trim().max(120).default(""),
  share: z.boolean().default(false),
});

/** Attach a Daily Proof photo to today's check-in for a habit (checking it in if needed). */
export async function attachProof(input: z.input<typeof ProofInput>): Promise<CheckinResult | ActionError> {
  const user = await actionUser();
  const parsed = ProofInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  const { habitId, photoUrl, caption, share } = parsed.data;

  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloud || !photoUrl.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`)) {
    return { ok: false, error: "Upload not recognised." };
  }

  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const today = todayIn(user.timezone);
  const proof = await DailyProof.findOne({ userId, date: today, sentAt: { $ne: null } }).lean();
  if (!proof || proof.completed || !proof.expiresAt || Date.now() > proof.expiresAt.getTime() + PROOF_GRACE_MS) {
    return { ok: false, error: "Today's proof window has closed. A new one comes tomorrow." };
  }

  let result: CheckinResult;
  const existing = await Checkin.findOne({ userId, habitId, date: today }).lean();
  if (existing) {
    result = {
      ok: true,
      checkinId: existing._id.toString(),
      streak: 0,
      totalDays: 0,
      milestone: null,
      levelUp: null,
      newBadges: [],
      comeback: false,
      allDone: false,
    };
  } else {
    const r = await performCheckIn(user, habitId, false);
    if (!r.ok) return r;
    result = r;
  }

  const checkinId = new Types.ObjectId(result.checkinId);
  await Checkin.updateOne({ _id: checkinId }, { $set: { photoUrl, caption } });
  // Photos default to private; the user explicitly chose to share or not.
  await Post.updateOne(
    { checkinId, type: "checkin" },
    { $set: { photoUrl, caption, visibility: share ? (user.isPrivate ? "followers" : "public") : "private", "payload.proven": true } },
  );
  await DailyProof.updateOne({ _id: proof._id }, { $set: { completed: true } });

  if (await awardBadge(userId, "first_proof")) result.newBadges.push("first_proof");
  const proofs = await Checkin.countDocuments({ userId, photoUrl: { $ne: null } });
  if (proofs >= 50 && (await awardBadge(userId, "proofs_50"))) result.newBadges.push("proofs_50");

  revalidatePath("/today");
  revalidatePath("/feed");
  return result;
}
