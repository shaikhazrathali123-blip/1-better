import type { Metadata } from "next";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { addDays, todayIn, weekStartOf } from "@/lib/dates";
import { recomputeStreak } from "@/lib/streaks";
import { listBadges } from "@/lib/badges";
import { archetypeFor, levelName, nextLevel } from "@/lib/identity";
import { Checkin } from "@/models/Checkin";
import { Habit } from "@/models/Habit";
import { ProgressView } from "./ProgressView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Progress" };

export default async function ProgressPage() {
  const user = await requireUser();
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const today = todayIn(user.timezone);
  const from = addDays(weekStartOf(today), -11 * 7);
  const [streak, badges, rows, activeHabits] = await Promise.all([
    recomputeStreak(userId, user.timezone),
    listBadges(userId),
    Checkin.aggregate<{ _id: string; n: number }>([
      { $match: { userId, date: { $gte: from, $lte: today } } },
      { $group: { _id: "$date", n: { $sum: 1 } } },
    ]),
    Habit.countDocuments({ userId, active: true }),
  ]);
  const counts = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  const next = nextLevel(streak.totalDays);

  return (
    <ProgressView
      userId={user.id}
      today={today}
      counts={counts}
      maxPerDay={Math.max(activeHabits, ...rows.map((r) => r.n), 1)}
      streak={streak}
      badges={badges}
      next={next}
      card={{
        archetype: archetypeFor(user.identity),
        level: user.identityLevel,
        levelName: levelName(user.identityLevel),
        day: Math.max(1, streak.totalDays),
        streak: streak.current,
        name: user.name,
        statement: user.identity,
        state: streak.state,
      }}
    />
  );
}
