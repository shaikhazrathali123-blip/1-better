import { Types } from "mongoose";
import { Crew, type ICrew } from "@/models/Crew";
import { CrewMember } from "@/models/CrewMember";
import { Reply } from "@/models/Reply";
import { SocialEvent } from "@/models/SocialEvent";
import { crewFullDays, crewIdsFor } from "./crews";
import { Checkin } from "@/models/Checkin";
import { Habit } from "@/models/Habit";
import { Post } from "@/models/Post";
import { Reaction } from "@/models/Reaction";
import { Wrapped, type WrappedStats } from "@/models/Wrapped";
import { addDays, todayIn, zonedInstant } from "./dates";
import { multiplier } from "./curve";
import { walkStreak } from "./streaks";

function warmLine(s: Omit<WrappedStats, "line">): string {
  if (s.daysShownUp === 0) return "New week, clean slate. Two minutes is all it takes.";
  if (s.daysShownUp === 7) return "Seven for seven. This is who you are now.";
  if (s.neverMissedTwice) return "You never missed twice. That's the whole game.";
  if (s.twoMinSaves > 0) return "Some days were small. You showed up anyway.";
  return "Every vote counts. Next week, just don't miss twice.";
}

/** The community chapter: your best crew's week, and the cheer you gave. */
async function buildTogether(userId: Types.ObjectId | string, weekStart: string, weekEnd: string, start: Date, end: Date) {
  const uid = typeof userId === "string" ? new Types.ObjectId(userId) : userId;
  const range = { $gte: start, $lt: end };
  const [reactions, replies, nudges, crewIds] = await Promise.all([
    Reaction.countDocuments({ userId: uid, createdAt: range }),
    Reply.countDocuments({ userId: uid, createdAt: range }),
    SocialEvent.countDocuments({ fromId: uid, kind: { $in: ["nudge", "hug"] }, createdAt: range }),
    crewIdsFor(uid),
  ]);
  let crewName: string | null = null;
  let crewAllInDays = 0;
  let crewVotes = 0;
  if (crewIds.length) {
    const crews = await Crew.find({ _id: { $in: crewIds } }).lean<ICrew[]>();
    for (const c of crews) {
      const days = await crewFullDays(c, weekStart, weekEnd);
      if (crewName === null || days > crewAllInDays) {
        crewName = c.name;
        crewAllInDays = days;
        const mates = await CrewMember.find({ crewId: c._id, userId: { $ne: uid } }).distinct("userId");
        crewVotes = await Checkin.countDocuments({ userId: { $in: mates }, date: { $gte: weekStart, $lte: weekEnd } });
      }
    }
  }
  return { crewName, crewAllInDays, crewVotes, cheersSent: reactions + replies, nudgesSent: nudges };
}

/** Build the recap for the Monday-started week `weekStart` (stored unless `persist` is false). */
export async function buildWrapped(userId: Types.ObjectId | string, tz: string, weekStart: string, persist = true) {
  const weekEnd = addDays(weekStart, 6);
  const today = todayIn(tz);
  const upTo = today < weekEnd ? today : weekEnd; // a week in progress counts up to today
  const [weekRows, allDates, firstEver] = await Promise.all([
    Checkin.find({ userId, date: { $gte: weekStart, $lte: weekEnd } }).lean(),
    Checkin.distinct("date", { userId, date: { $lte: weekEnd } }) as Promise<string[]>,
    Checkin.findOne({ userId }, { date: 1 }).sort({ date: 1 }).lean(),
  ]);
  const days = new Set(allDates);
  const earliest = firstEver?.date ?? weekStart;

  const counts = new Map<string, number>();
  for (const r of weekRows) counts.set(r.habitId.toString(), (counts.get(r.habitId.toString()) ?? 0) + 1);
  const bestId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const best = bestId ? await Habit.findById(bestId, { title: 1 }).lean() : null;

  // Never missed twice within the week (ignoring days before the first check-in).
  let neverMissedTwice = true;
  let run = 0;
  for (let d = weekStart; d <= upTo; d = addDays(d, 1)) {
    if (d < earliest) continue;
    if (days.has(d)) run = 0;
    else if (++run >= 2) neverMissedTwice = false;
  }

  const before = allDates.filter((d) => d < weekStart).length;
  const start = zonedInstant(weekStart, "00:00", tz);
  const end = zonedInstant(addDays(weekEnd, 1), "00:00", tz);
  const postIds = await Post.find({ userId }, { _id: 1 }).distinct("_id");
  const reactions = await Reaction.countDocuments({ postId: { $in: postIds }, createdAt: { $gte: start, $lt: end } });

  const base = {
    daysShownUp: new Set(weekRows.map((r) => r.date)).size,
    habitsDone: weekRows.length,
    twoMinSaves: weekRows.filter((r) => r.isTwoMin).length,
    bestHabit: best?.title ?? null,
    streakStart: walkStreak(days, addDays(weekStart, -1), earliest).current,
    streakEnd: walkStreak(days, upTo, earliest).current,
    curveStart: multiplier(before),
    curveEnd: multiplier(allDates.length),
    proofs: weekRows.filter((r) => !!r.photoUrl).length,
    reactions,
    neverMissedTwice: neverMissedTwice && weekRows.length > 0,
  };
  const together = await buildTogether(userId, weekStart, weekEnd, start, end);
  const stats: WrappedStats = { ...base, line: warmLine(base), together };

  if (persist) await Wrapped.updateOne({ userId, weekStart }, { $set: { stats }, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
  return stats;
}
