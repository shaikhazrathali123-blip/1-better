"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { actionUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { HABIT_ICONS } from "@/lib/presets";
import { safeTz } from "@/lib/dates";
import { canSeePost, isBlockedBetween, relationship } from "@/lib/social";
import { Habit } from "@/models/Habit";
import { Post } from "@/models/Post";
import { User, type IUser } from "@/models/User";
import { Streak } from "@/models/Streak";
import { Partnership } from "@/models/Partnership";
import { recordSocialEvent } from "@/lib/notify";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const HabitInput = z.object({
  title: z.string().trim().min(1).max(60),
  track: z.enum(["glow", "vital"]),
  icon: z.enum(HABIT_ICONS).default("Sparkles"),
  stackAnchor: z.string().trim().max(80).default(""),
  twoMinVersion: z.string().trim().max(80).default(""),
  reminderTime: hhmm.nullable().default(null),
});

const MAX_ACTIVE = 8;

const OnboardingInput = z.object({
  identity: z.string().trim().min(3).max(120),
  timezone: z.string().max(64),
  habits: z.array(HabitInput).min(3).max(5),
});

export async function completeOnboarding(input: z.input<typeof OnboardingInput>) {
  const user = await actionUser();
  const parsed = OnboardingInput.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Please pick 3 to 5 habits." };
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const { identity, timezone, habits } = parsed.data;

  // Re-running onboarding replaces the active set.
  await Habit.updateMany({ userId, active: true }, { $set: { active: false } });
  await Habit.insertMany(habits.map((h, i) => ({ ...h, userId, order: i })));
  // `onboarded` is set by finishOnboarding() after the reveal + install steps,
  // so the onboarding page never redirects away mid-flow.
  await User.updateOne({ _id: userId }, { $set: { identity, timezone: safeTz(timezone) } });
  await Streak.updateOne({ userId }, { $setOnInsert: { userId } }, { upsert: true });
  return { ok: true as const };
}

/** Final onboarding step: mark the user as onboarded (requires saved habits). */
export async function finishOnboarding() {
  const user = await actionUser();
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  if (!(await Habit.exists({ userId, active: true }))) return { ok: false as const, error: "Pick your habits first." };
  await User.updateOne({ _id: userId }, { $set: { onboarded: true } });
  return { ok: true as const };
}

export async function createHabit(input: z.input<typeof HabitInput>) {
  const user = await actionUser();
  const parsed = HabitInput.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Check the habit details." };
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const count = await Habit.countDocuments({ userId, active: true });
  if (count >= MAX_ACTIVE) return { ok: false as const, error: `Keep it focused: ${MAX_ACTIVE} habits max.` };
  const h = await Habit.create({ ...parsed.data, userId, order: count });
  revalidatePath("/today");
  revalidatePath("/you");
  return { ok: true as const, id: h._id.toString() };
}

const UpdateInput = z.object({ id: objectId, patch: HabitInput.partial() });

export async function updateHabit(input: z.input<typeof UpdateInput>) {
  const user = await actionUser();
  const parsed = UpdateInput.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Check the habit details." };
  await connectDb();
  const res = await Habit.updateOne(
    { _id: parsed.data.id, userId: new Types.ObjectId(user.id) },
    { $set: parsed.data.patch },
  );
  if (!res.matchedCount) return { ok: false as const, error: "Habit not found." };
  revalidatePath("/today");
  revalidatePath("/you");
  return { ok: true as const };
}

export async function archiveHabit(input: { id: string }) {
  const user = await actionUser();
  const parsed = z.object({ id: objectId }).safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid input." };
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const active = await Habit.countDocuments({ userId, active: true });
  if (active <= 1) return { ok: false as const, error: "Keep at least one habit." };
  await Habit.updateOne({ _id: parsed.data.id, userId }, { $set: { active: false } });
  revalidatePath("/today");
  revalidatePath("/you");
  return { ok: true as const };
}

const CopyInput = z.object({
  postId: objectId,
  stackAnchor: z.string().trim().max(80),
  twoMinVersion: z.string().trim().max(80),
  /** Also ask the author to be habit partners on it. */
  partner: z.boolean().default(false),
});

/** "Copy this habit": add the habit + its stack + 2-minute version from a post. */
export async function copyHabit(input: z.input<typeof CopyInput>) {
  const user = await actionUser();
  const parsed = CopyInput.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid input." };
  await connectDb();
  const post = await Post.findById(parsed.data.postId).lean();
  if (!post || post.type !== "checkin") return { ok: false as const, error: "Post not found." };

  const authorId = post.userId.toString();
  const author = await User.findById(authorId, { isPrivate: 1 }).lean<IUser>();
  const visible = canSeePost({
    isSelf: authorId === user.id,
    visibility: post.visibility,
    authorPrivate: !!author?.isPrivate,
    follows: (await relationship(user.id, authorId)) === "following",
    blocked: await isBlockedBetween(user.id, authorId),
  });
  if (!visible) return { ok: false as const, error: "Post not found." };

  const p = post.payload as Record<string, string>;
  const icon = (HABIT_ICONS as readonly string[]).includes(p.icon ?? "") ? p.icon : "Sparkles";
  const userId = new Types.ObjectId(user.id);
  const count = await Habit.countDocuments({ userId, active: true });
  if (count >= MAX_ACTIVE) return { ok: false as const, error: `Keep it focused: ${MAX_ACTIVE} habits max.` };
  const created = await Habit.create({
    userId,
    title: String(p.habitTitle ?? "New habit").slice(0, 60),
    track: p.track === "vital" ? "vital" : "glow",
    icon,
    stackAnchor: parsed.data.stackAnchor,
    twoMinVersion: parsed.data.twoMinVersion,
    order: count,
    copiedFromHabitId: Types.ObjectId.isValid(p.habitId ?? "") ? new Types.ObjectId(p.habitId) : null,
  });

  let partnerRequested = false;
  if (parsed.data.partner && authorId !== user.id && Types.ObjectId.isValid(p.habitId ?? "")) {
    const theirHabit = await Habit.findOne({ _id: p.habitId, userId: post.userId, active: true }, { title: 1 }).lean();
    if (theirHabit) {
      try {
        await Partnership.create({
          requesterId: userId,
          requesterHabitId: created._id,
          partnerId: post.userId,
          partnerHabitId: theirHabit._id,
          title: theirHabit.title,
        });
        partnerRequested = true;
        const first = user.name.split(/\s+/)[0] ?? user.name;
        await recordSocialEvent({
          toId: post.userId,
          fromId: userId,
          kind: "partner_request",
          text: `${first} wants to do ${theirHabit.title} with you.`,
          url: "/feed?tab=together",
          key: `partner_request:${created._id}`,
          push: { title: `${first} wants to be habit partners`, body: `${theirHabit.title}, together. Tap to accept.` },
        });
      } catch (err) {
        if ((err as { code?: number }).code !== 11000) throw err;
      }
    }
  }
  revalidatePath("/today");
  return { ok: true as const, partnerRequested };
}
