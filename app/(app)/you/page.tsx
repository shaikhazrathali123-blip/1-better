import type { Metadata } from "next";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { getActiveHabits } from "@/lib/data";
import { getStreak } from "@/lib/streaks";
import { archetypeFor, levelName } from "@/lib/identity";
import { todayIn, weekStartOf } from "@/lib/dates";
import { Follow } from "@/models/Follow";
import { Block } from "@/models/Block";
import { User, type IUser } from "@/models/User";
import { Wrapped } from "@/models/Wrapped";
import { YouView } from "./YouView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "You" };

export default async function YouPage() {
  const user = await requireUser();
  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const streak = await getStreak(userId);
  const [habits, requests, blocks, wrapped] = await Promise.all([
    getActiveHabits(user.id, streak.perHabit),
    Follow.find({ followingId: userId, status: "pending" }).sort({ createdAt: -1 }).limit(50).lean(),
    Block.find({ userId }).limit(100).lean(),
    Wrapped.find({ userId }, { weekStart: 1 }).sort({ weekStart: -1 }).limit(1).lean(),
  ]);
  const ids = [...requests.map((r) => r.followerId), ...blocks.map((b) => b.targetId)];
  const people = await User.find({ _id: { $in: ids } }, { name: 1, picture: 1 }).lean<IUser[]>();
  const person = (id: Types.ObjectId) => {
    const p = people.find((x) => x._id.equals(id));
    return { id: id.toString(), name: p?.name ?? "Someone", picture: p?.picture ?? null };
  };

  return (
    <YouView
      user={user}
      archetype={archetypeFor(user.identity)}
      levelName={levelName(user.identityLevel)}
      streak={streak}
      habits={habits}
      requests={requests.map((r) => person(r.followerId))}
      blocked={blocks.map((b) => person(b.targetId))}
      wrappedWeek={wrapped[0]?.weekStart ?? weekStartOf(todayIn(user.timezone))}
    />
  );
}
