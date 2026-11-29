import "server-only";
import { Types } from "mongoose";
import { Checkin } from "@/models/Checkin";
import { Habit, type IHabit } from "@/models/Habit";
import { Post, type Visibility } from "@/models/Post";
import { User } from "@/models/User";
import type { CurrentUser } from "./auth";
import { awardBadge } from "./badges";
import { afterCheckIn } from "./community";
import { multiplier } from "./curve";
import { diffDays, todayIn } from "./dates";
import { levelFor, levelName } from "./identity";
import { getStreak, recomputeStreak } from "./streaks";
import type { ActionError, CheckinResult } from "./types";

const MILESTONES = [7, 30, 100] as const;

export function habitSnapshot(h: IHabit) {
  return {
    habitId: h._id.toString(),
    habitTitle: h.title,
    track: h.track,
    icon: h.icon,
    stackAnchor: h.stackAnchor,
    twoMinVersion: h.twoMinVersion,
    challengeKey: h.challengeKey ?? null,
  };
}

/**
 * Check in one habit for "today" in the user's timezone, then derive
 * everything that follows: streak, badges, level-ups and auto-posts.
 */
export async function performCheckIn(
  user: CurrentUser,
  habitId: string,
  isTwoMin: boolean,
): Promise<CheckinResult | ActionError> {
  const userId = new Types.ObjectId(user.id);
  const habit = await Habit.findOne({ _id: habitId, userId, active: true }).lean<IHabit>();
  if (!habit) return { ok: false, error: "Habit not found." };

  const today = todayIn(user.timezone);
  const before = await getStreak(userId);
  const doneTodayBefore = await Checkin.countDocuments({ userId, date: today });

  let checkinId: Types.ObjectId;
  try {
    const c = await Checkin.create({ userId, habitId: habit._id, date: today, isTwoMin });
    checkinId = c._id;
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { ok: false, error: "Already done today." };
    throw err;
  }

  const snap = await recomputeStreak(userId, user.timezone);
  const firstToday = doneTodayBefore === 0;
  const activeCount = await Habit.countDocuments({ userId, active: true });
  const allDone = doneTodayBefore + 1 >= activeCount;

  // Comeback: first vote today after at least one missed day.
  const comeback =
    firstToday && !!before.lastActiveDate && before.lastActiveDate < today && diffDays(today, before.lastActiveDate) >= 2;
  const milestone = firstToday ? (MILESTONES.find((m) => m === snap.current) ?? null) : null;

  const awarded: string[] = [];
  const award = async (kind: string) => {
    if (await awardBadge(userId, kind)) awarded.push(kind);
  };
  await award("first_checkin");
  if (isTwoMin) await award("first_two_min");
  if (allDone) await award("perfect_day");
  if (milestone) await award(`streak_${milestone}`);
  if (comeback) await award("first_comeback");
  if (multiplier(snap.totalDays) >= 1.5) await award("curve_1_5");

  const newLevel = levelFor(snap.totalDays);
  const levelUp = newLevel > user.identityLevel ? { level: newLevel, name: levelName(newLevel) } : null;
  if (levelUp) await User.updateOne({ _id: userId }, { $set: { identityLevel: newLevel } });

  // Auto-generated posts. Text check-ins default to followers; moments to public.
  const momentVis: Visibility = user.isPrivate ? "followers" : "public";
  const base = { userId, checkinId, createdAt: new Date() };
  const posts: Array<Record<string, unknown>> = [
    { ...base, type: "checkin", visibility: "followers", payload: { ...habitSnapshot(habit), isTwoMin, streak: snap.current } },
  ];
  if (milestone) posts.push({ ...base, type: "milestone", visibility: momentVis, payload: { days: milestone } });
  if (levelUp) posts.push({ ...base, type: "levelup", visibility: momentVis, payload: { level: levelUp.level, levelName: levelUp.name } });
  if (comeback) posts.push({ ...base, type: "comeback", visibility: momentVis, payload: { streak: snap.current } });
  if (firstToday && snap.totalDays > 0 && snap.totalDays % 10 === 0) {
    posts.push({ ...base, type: "curve", visibility: momentVis, payload: { days: snap.totalDays, multiplier: multiplier(snap.totalDays) } });
  }
  await Post.insertMany(posts);
  if (awarded.length) await Checkin.updateOne({ _id: checkinId }, { $set: { awarded } });

  // Community side effects never block or fail the vote itself.
  try {
    await afterCheckIn(user, habit._id, firstToday);
  } catch (err) {
    console.error("[community] afterCheckIn failed", err);
  }

  return {
    ok: true,
    checkinId: checkinId.toString(),
    streak: snap.current,
    totalDays: snap.totalDays,
    milestone,
    levelUp,
    newBadges: awarded,
    comeback,
    allDone,
  };
}
