import type { Types } from "mongoose";
import { Checkin } from "@/models/Checkin";
import { Streak } from "@/models/Streak";
import { addDays, todayIn } from "./dates";

export interface StreakSnapshot {
  current: number;
  longest: number;
  missesInRow: number;
  state: "alive" | "embers";
  totalDays: number;
  lastActiveDate: string | null;
  perHabit: Record<string, number>;
}

/**
 * Never miss twice.
 * Walk back from `today`: active days add to the streak; one missed day is
 * forgiven (embers); two missed days in a row end the run. Today never
 * counts as a miss because the day isn't over yet.
 */
export function walkStreak(days: Set<string>, today: string, earliest: string) {
  let current = days.has(today) ? 1 : 0;
  let misses = 0;
  for (let d = addDays(today, -1); d >= earliest; d = addDays(d, -1)) {
    if (days.has(d)) {
      current++;
      misses = 0;
    } else if (++misses >= 2) {
      break;
    }
  }

  let missesInRow = 0;
  if (!days.has(today)) {
    for (let d = addDays(today, -1); d >= earliest && !days.has(d) && missesInRow < 2; d = addDays(d, -1)) {
      missesInRow++;
    }
  }
  if (missesInRow >= 2) current = 0;
  return { current, missesInRow };
}

const LOOKBACK_DAYS = 800;

/** Recompute from check-ins (source of truth) and persist the streak doc. */
export async function recomputeStreak(userId: Types.ObjectId | string, tz: string): Promise<StreakSnapshot> {
  const today = todayIn(tz);
  const rows = await Checkin.find(
    { userId, date: { $gte: addDays(today, -LOOKBACK_DAYS), $lte: today } },
    { date: 1, habitId: 1 },
  ).lean();

  const all = new Set<string>();
  const byHabit = new Map<string, Set<string>>();
  for (const r of rows) {
    all.add(r.date);
    const k = r.habitId.toString();
    if (!byHabit.has(k)) byHabit.set(k, new Set());
    byHabit.get(k)!.add(r.date);
  }
  const sorted = [...all].sort();
  const earliest = sorted[0] ?? today;
  const lastActiveDate = sorted[sorted.length - 1] ?? null;

  const overall = walkStreak(all, today, earliest);
  const perHabit: Record<string, number> = {};
  for (const [habitId, set] of byHabit) {
    const first = [...set].sort()[0]!;
    perHabit[habitId] = walkStreak(set, today, first).current;
  }
  const totalDays = (await Checkin.distinct("date", { userId })).length;

  const prev = await Streak.findOne({ userId }, { longest: 1 }).lean();
  const longest = Math.max(prev?.longest ?? 0, overall.current);
  const state: "alive" | "embers" = overall.missesInRow >= 1 ? "embers" : "alive";

  const snapshot: StreakSnapshot = {
    current: overall.current,
    longest,
    missesInRow: overall.missesInRow,
    state,
    totalDays,
    lastActiveDate,
    perHabit,
  };
  await Streak.updateOne({ userId }, { $set: snapshot }, { upsert: true });
  return snapshot;
}

export async function getStreak(userId: Types.ObjectId | string): Promise<StreakSnapshot> {
  const s = await Streak.findOne({ userId }).lean();
  return {
    current: s?.current ?? 0,
    longest: s?.longest ?? 0,
    missesInRow: s?.missesInRow ?? 0,
    state: s?.state ?? "alive",
    totalDays: s?.totalDays ?? 0,
    lastActiveDate: s?.lastActiveDate ?? null,
    perHabit: (s?.perHabit as Record<string, number>) ?? {},
  };
}
