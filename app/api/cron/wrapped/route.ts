import { NextResponse, type NextRequest } from "next/server";
import { connectDb } from "@/lib/db";
import { cronGuard } from "@/lib/cron";
import { localParts, weekStartOf } from "@/lib/dates";
import { buildWrapped } from "@/lib/wrapped";
import { sendPush } from "@/lib/push";
import { User, type IUser } from "@/models/User";
import { Wrapped } from "@/models/Wrapped";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Hourly on Sundays: build recaps for users whose local time is 18:00. */
export async function GET(request: NextRequest) {
  const denied = cronGuard(request);
  if (denied) return denied;
  await connectDb();
  const now = new Date();
  let built = 0;

  const users = User.find({ onboarded: true, isDemo: { $ne: true } }, { timezone: 1 }).lean<IUser[]>().cursor();
  for await (const u of users) {
    const { date, hour, weekday } = localParts(u.timezone, now);
    if (weekday !== 0 || hour !== 18) continue;
    const weekStart = weekStartOf(date);
    if (await Wrapped.exists({ userId: u._id, weekStart })) continue;
    await buildWrapped(u._id, u.timezone, weekStart);
    built++;
    await sendPush(u._id, { title: "Your week is ready ✨", body: "Tap to see your Weekly Wrapped.", url: `/wrapped/${weekStart}`, tag: "wrapped" });
  }
  return NextResponse.json({ ok: true, built });
}
