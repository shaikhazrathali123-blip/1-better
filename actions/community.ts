"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { Types } from "mongoose";
import { z } from "zod";
import { actionUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { INVITE_COOKIE, inviteCookieOptions } from "@/lib/cookies";
import { CHALLENGE_KEYS, challengeByKey } from "@/lib/challenges";
import { CREW_MAX, INVITE_CODE_RE, MAX_CREWS_PER_USER, newInviteCode } from "@/lib/crews";
import { canReach, votedToday } from "@/lib/community";
import { recordSocialEvent } from "@/lib/notify";
import { REPLIES, REPLY_KINDS } from "@/lib/replies";
import { findVisiblePost, isBlockedBetween } from "@/lib/social";
import { Crew, type ICrew } from "@/models/Crew";
import { CrewMember } from "@/models/CrewMember";
import { Habit } from "@/models/Habit";
import { Partnership } from "@/models/Partnership";
import { Reply } from "@/models/Reply";
import { SocialEvent } from "@/models/SocialEvent";
import { User, type IUser } from "@/models/User";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const MAX_ACTIVE_HABITS = 8;
const firstName = (name: string) => name.split(/\s+/)[0] ?? name;

/* ───────────── Crews ───────────── */

const CrewName = z.string().trim().min(2).max(40);

export async function createCrew(input: { name: string }) {
  const user = await actionUser();
  const parsed = CrewName.safeParse(input.name);
  if (!parsed.success) return { ok: false as const, error: "Give your crew a name (2–40 characters)." };
  await connectDb();
  const me = new Types.ObjectId(user.id);
  if ((await CrewMember.countDocuments({ userId: me })) >= MAX_CREWS_PER_USER) {
    return { ok: false as const, error: `You can be in ${MAX_CREWS_PER_USER} crews at most.` };
  }
  const today = todayIn(user.timezone);
  let crew: ICrew | null = null;
  for (let i = 0; i < 3 && !crew; i++) {
    try {
      crew = (await Crew.create({ name: parsed.data, ownerId: me, inviteCode: newInviteCode(), createdDate: today })).toObject();
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  if (!crew) return { ok: false as const, error: "Couldn't create the crew. Try again." };
  await CrewMember.create({ crewId: crew._id, userId: me, role: "owner", joinedDate: today });
  revalidatePath("/feed");
  return { ok: true as const, id: crew._id.toString() };
}

export async function joinCrew(input: { code: string }) {
  const user = await actionUser();
  if (!INVITE_CODE_RE.test(input.code)) return { ok: false as const, error: "That invite link isn't valid." };
  await connectDb();
  const store = await cookies();
  store.set(INVITE_COOKIE, "", inviteCookieOptions(0));
  const crew = await Crew.findOne({ inviteCode: input.code }).lean<ICrew>();
  if (!crew) return { ok: false as const, error: "That invite link has expired." };
  const me = new Types.ObjectId(user.id);
  if (await CrewMember.exists({ crewId: crew._id, userId: me })) return { ok: true as const, id: crew._id.toString() };

  const memberIds = await CrewMember.find({ crewId: crew._id }).distinct("userId");
  if (memberIds.length >= CREW_MAX) return { ok: false as const, error: `This crew is full (${CREW_MAX} people).` };
  if ((await CrewMember.countDocuments({ userId: me })) >= MAX_CREWS_PER_USER) {
    return { ok: false as const, error: `You can be in ${MAX_CREWS_PER_USER} crews at most.` };
  }
  for (const m of memberIds) {
    if (await isBlockedBetween(user.id, m.toString())) return { ok: false as const, error: "You can't join this crew." };
  }

  try {
    await CrewMember.create({ crewId: crew._id, userId: me, role: "member", joinedDate: todayIn(user.timezone) });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
  }
  const name = firstName(user.name);
  for (const m of memberIds) {
    await recordSocialEvent({
      toId: m,
      fromId: me,
      kind: "crew_join",
      text: `${name} joined ${crew.name}.`,
      url: `/crew/${crew._id}`,
      key: `crew_join:${crew._id}:${user.id}:${m}`,
      push: m.equals(crew.ownerId) ? { title: `${name} joined ${crew.name}`, body: "Your crew just got stronger." } : undefined,
    });
  }
  revalidatePath("/feed");
  return { ok: true as const, id: crew._id.toString() };
}

/** Forget a remembered invite (after "Not now", or once the join page has been seen). */
export async function dismissInvite() {
  const store = await cookies();
  if (store.get(INVITE_COOKIE)) store.set(INVITE_COOKIE, "", inviteCookieOptions(0));
  return { ok: true as const };
}

export async function leaveCrew(input: { crewId: string }) {
  const user = await actionUser();
  const parsed = objectId.safeParse(input.crewId);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  const crewId = new Types.ObjectId(parsed.data);
  const me = new Types.ObjectId(user.id);
  const res = await CrewMember.deleteOne({ crewId, userId: me });
  if (!res.deletedCount) return { ok: false as const };
  const next = await CrewMember.findOne({ crewId }).sort({ createdAt: 1 }).lean();
  if (!next) {
    await Crew.deleteOne({ _id: crewId });
  } else {
    const crew = await Crew.findById(crewId, { ownerId: 1 }).lean<ICrew>();
    if (crew?.ownerId.equals(me)) {
      await Crew.updateOne({ _id: crewId }, { $set: { ownerId: next.userId } });
      await CrewMember.updateOne({ _id: next._id }, { $set: { role: "owner" } });
    }
  }
  revalidatePath("/feed");
  return { ok: true as const };
}

async function ownedCrew(userId: string, crewId: string) {
  if (!objectId.safeParse(crewId).success) return null;
  return Crew.findOne({ _id: crewId, ownerId: new Types.ObjectId(userId) }).lean<ICrew>();
}

export async function renameCrew(input: { crewId: string; name: string }) {
  const user = await actionUser();
  const parsed = CrewName.safeParse(input.name);
  if (!parsed.success) return { ok: false as const, error: "2–40 characters." };
  await connectDb();
  const crew = await ownedCrew(user.id, input.crewId);
  if (!crew) return { ok: false as const, error: "Only the crew's owner can rename it." };
  await Crew.updateOne({ _id: crew._id }, { $set: { name: parsed.data } });
  revalidatePath(`/crew/${crew._id}`);
  return { ok: true as const };
}

export async function removeCrewMember(input: { crewId: string; userId: string }) {
  const user = await actionUser();
  if (!objectId.safeParse(input.userId).success || input.userId === user.id) return { ok: false as const };
  await connectDb();
  const crew = await ownedCrew(user.id, input.crewId);
  if (!crew) return { ok: false as const };
  await CrewMember.deleteOne({ crewId: crew._id, userId: new Types.ObjectId(input.userId) });
  revalidatePath(`/crew/${crew._id}`);
  return { ok: true as const };
}

/** New invite code: the old link stops working (owner only). */
export async function resetInvite(input: { crewId: string }) {
  const user = await actionUser();
  await connectDb();
  const crew = await ownedCrew(user.id, input.crewId);
  if (!crew) return { ok: false as const };
  const code = newInviteCode();
  await Crew.updateOne({ _id: crew._id }, { $set: { inviteCode: code } });
  revalidatePath(`/crew/${crew._id}`);
  return { ok: true as const, code };
}

/* ───────────── Nudges & support ───────────── */

const NudgeInput = z.object({ targetId: objectId, kind: z.enum(["nudge", "hug"]) });

/**
 * "nudge": one tap for someone close who hasn't voted today.
 * "hug": support for someone on embers. Each is once per person per day.
 */
export async function sendNudge(input: z.input<typeof NudgeInput>) {
  const user = await actionUser();
  const parsed = NudgeInput.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid input." };
  await connectDb();
  const { targetId, kind } = parsed.data;
  if (!(await canReach(user.id, targetId))) return { ok: false as const, error: "You can nudge crew mates, partners and people you follow." };
  const target = await User.findById(targetId, { timezone: 1, name: 1 }).lean<IUser>();
  if (!target) return { ok: false as const, error: "Not found." };
  if (kind === "nudge" && (await votedToday(target._id))) return { ok: false as const, error: `${firstName(target.name)} already voted today.` };

  const name = firstName(user.name);
  const ok = await recordSocialEvent({
    toId: target._id,
    fromId: user.id,
    kind,
    text: kind === "nudge" ? `${name} nudged you. Even 2 minutes counts.` : `${name} sent you a 🫂`,
    url: "/today",
    key: `${kind}:${user.id}:${targetId}:${todayIn(target.timezone)}`,
    push:
      kind === "nudge"
        ? { title: `${name} nudged you 👋`, body: "Your circle is waiting. Even 2 minutes counts." }
        : { title: `${name} sent you a 🫂`, body: "One miss is human. Come back today." },
  });
  if (!ok) return { ok: false as const, error: kind === "nudge" ? "Already nudged today." : "Already sent today." };
  return { ok: true as const };
}

/* ───────────── Preset replies ───────────── */

const ReplyInput = z.object({ postId: objectId, kind: z.enum(REPLY_KINDS).nullable() });

/** Set (or clear, with kind null) my one preset reply on a post. */
export async function setReply(input: z.input<typeof ReplyInput>) {
  const user = await actionUser();
  const parsed = ReplyInput.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  const post = await findVisiblePost(user.id, parsed.data.postId);
  if (!post || post.userId.toString() === user.id) return { ok: false as const };
  const key = { postId: post._id, userId: new Types.ObjectId(user.id) };
  const eventKey = `reply:${post._id}:${user.id}`;
  if (!parsed.data.kind) {
    await Reply.deleteOne(key);
    await SocialEvent.deleteOne({ key: eventKey, pushedAt: null });
    return { ok: true as const, kind: null };
  }
  await Reply.updateOne(key, { $set: { kind: parsed.data.kind }, $setOnInsert: { ...key, createdAt: new Date() } }, { upsert: true });
  const text = `${firstName(user.name)}: “${REPLIES[parsed.data.kind]}”`;
  const updated = await SocialEvent.updateOne({ key: eventKey }, { $set: { text, readAt: null } });
  if (!updated.matchedCount) {
    await recordSocialEvent({ toId: post.userId, fromId: user.id, kind: "reply", text, url: "/feed", key: eventKey, postId: post._id });
  }
  return { ok: true as const, kind: parsed.data.kind };
}

/* ───────────── Habit partners ───────────── */

export async function respondToPartner(input: { id: string; accept: boolean }) {
  const user = await actionUser();
  if (!objectId.safeParse(input.id).success) return { ok: false as const };
  await connectDb();
  const p = await Partnership.findOne({ _id: input.id, partnerId: new Types.ObjectId(user.id), status: "pending" }).lean();
  if (!p) return { ok: false as const };
  if (!input.accept) {
    await Partnership.deleteOne({ _id: p._id });
  } else {
    await Partnership.updateOne({ _id: p._id }, { $set: { status: "active" } });
    await recordSocialEvent({
      toId: p.requesterId,
      fromId: user.id,
      kind: "partner_accept",
      text: `${firstName(user.name)} is your partner on ${p.title} now.`,
      url: "/today",
      key: `partner_accept:${p._id}`,
      push: { title: `You and ${firstName(user.name)} are partners 🤝`, body: `${p.title}, together. You'll see each other's tick.` },
    });
  }
  revalidatePath("/feed");
  revalidatePath("/today");
  return { ok: true as const };
}

export async function endPartnership(input: { id: string }) {
  const user = await actionUser();
  if (!objectId.safeParse(input.id).success) return { ok: false as const };
  await connectDb();
  const me = new Types.ObjectId(user.id);
  await Partnership.deleteOne({ _id: input.id, $or: [{ requesterId: me }, { partnerId: me }] });
  revalidatePath("/feed");
  revalidatePath("/today");
  return { ok: true as const };
}

/* ───────────── Challenges ───────────── */

export async function joinChallenge(input: { key: string }) {
  const user = await actionUser();
  const parsed = z.enum(CHALLENGE_KEYS).safeParse(input.key);
  if (!parsed.success) return { ok: false as const, error: "Challenge not found." };
  const def = challengeByKey(parsed.data)!;
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  if (await Habit.exists({ userId, active: true, challengeKey: def.key })) return { ok: false as const, error: "You're already in this challenge." };
  const count = await Habit.countDocuments({ userId, active: true });
  if (count >= MAX_ACTIVE_HABITS) return { ok: false as const, error: `Keep it focused: ${MAX_ACTIVE_HABITS} habits max. Archive one first.` };
  await Habit.create({
    userId,
    title: def.habit.title,
    track: def.track,
    icon: def.icon,
    stackAnchor: def.habit.stackAnchor,
    twoMinVersion: def.habit.twoMinVersion,
    order: count,
    challengeKey: def.key,
    challengeJoined: todayIn(user.timezone),
  });
  revalidatePath("/today");
  revalidatePath("/feed");
  return { ok: true as const };
}

export async function leaveChallenge(input: { key: string }) {
  const user = await actionUser();
  const parsed = z.enum(CHALLENGE_KEYS).safeParse(input.key);
  if (!parsed.success) return { ok: false as const };
  await connectDb();
  await Habit.updateMany({ userId: new Types.ObjectId(user.id), active: true, challengeKey: parsed.data }, { $set: { active: false } });
  revalidatePath("/today");
  revalidatePath("/feed");
  return { ok: true as const };
}

/* ───────────── Activity ───────────── */

export async function markActivityRead() {
  const user = await actionUser();
  await connectDb();
  await SocialEvent.updateMany({ toId: new Types.ObjectId(user.id), readAt: null }, { $set: { readAt: new Date() } });
  return { ok: true as const };
}
