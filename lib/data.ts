import "server-only";
import { Types } from "mongoose";
import type { CurrentUser } from "./auth";
import { connectDb } from "./db";
import { todayIn } from "./dates";
import { recomputeStreak } from "./streaks";
import { decorateHabits } from "./community";
import { Habit, type IHabit } from "@/models/Habit";
import { Checkin } from "@/models/Checkin";
import { DailyProof } from "@/models/DailyProof";
import type { CheckinView, HabitView } from "./types";

export function toHabitView(h: IHabit, perHabit: Record<string, number> = {}): HabitView {
  return {
    id: h._id.toString(),
    title: h.title,
    track: h.track,
    icon: h.icon,
    stackAnchor: h.stackAnchor ?? "",
    twoMinVersion: h.twoMinVersion ?? "",
    reminderTime: h.reminderTime ?? null,
    order: h.order ?? 0,
    streak: perHabit[h._id.toString()] ?? 0,
  };
}

export async function getActiveHabits(userId: string, perHabit?: Record<string, number>) {
  const rows = await Habit.find({ userId: new Types.ObjectId(userId), active: true })
    .sort({ order: 1, createdAt: 1 })
    .lean<IHabit[]>();
  return rows.map((h) => toHabitView(h, perHabit));
}

/** Everything the Today screen needs, computed in the user's timezone. */
export async function getTodayData(user: CurrentUser) {
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const today = todayIn(user.timezone);
  // Recompute so a day that just ended is reflected even before the cron runs.
  const streak = await recomputeStreak(userId, user.timezone);
  const [habits, checkins, proof] = await Promise.all([
    getActiveHabits(user.id, streak.perHabit).then((h) => decorateHabits(user.id, user.timezone, h)),
    Checkin.find({ userId, date: today }).lean(),
    DailyProof.findOne({ userId, date: today }).lean(),
  ]);
  const checkinViews: CheckinView[] = checkins.map((c) => ({
    id: c._id.toString(),
    habitId: c.habitId.toString(),
    isTwoMin: c.isTwoMin,
    photoUrl: c.photoUrl,
    createdAt: c.createdAt.toISOString(),
  }));
  const now = Date.now();
  const proofActive =
    !!proof?.sentAt && !!proof.expiresAt && !proof.completed && proof.expiresAt.getTime() > now;
  return {
    today,
    habits,
    checkins: checkinViews,
    streak,
    proof: proofActive ? { expiresAt: proof!.expiresAt!.toISOString() } : null,
  };
}
