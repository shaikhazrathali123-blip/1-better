import { NextResponse, type NextRequest } from "next/server";
import { connectDb } from "@/lib/db";
import { cronGuard } from "@/lib/cron";
import { localParts, zonedInstant } from "@/lib/dates";
import { sendPush } from "@/lib/push";
import { User, type IUser } from "@/models/User";
import { DailyProof } from "@/models/DailyProof";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const WINDOW_MS = 2 * 60 * 1000;
const START_MIN = 9 * 60;
const END_MIN = 21 * 60;

/**
 * Every 15 min:
 * 1. Make sure each user has today's Daily Proof scheduled at a random time
 *    between 09:00 and 21:00 in their timezone.
 * 2. Send every proof that's due: "Prove it." with a 2-minute window.
 */
export async function GET(request: NextRequest) {
  const denied = cronGuard(request);
  if (denied) return denied;
  await connectDb();
  const now = new Date();
  let scheduled = 0;
  let sent = 0;

  const users = User.find({ onboarded: true, isDemo: { $ne: true } }, { timezone: 1 }).lean<IUser[]>().cursor();
  for await (const u of users) {
    const { date, hour, minute } = localParts(u.timezone, now);
    const nowMin = hour * 60 + minute;
    if (nowMin >= END_MIN) continue;
    const exists = await DailyProof.exists({ userId: u._id, date });
    if (exists) continue;
    const from = Math.max(START_MIN, nowMin + 1);
    const at = from + Math.floor(Math.random() * Math.max(1, END_MIN - from));
    const hhmm = `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;
    try {
      await DailyProof.create({ userId: u._id, date, scheduledAt: zonedInstant(date, hhmm, u.timezone) });
      scheduled++;
    } catch {
      /* raced with another run: unique {userId, date} */
    }
  }

  const due = await DailyProof.find({ sentAt: null, scheduledAt: { $lte: now } }).limit(500).lean();
  for (const p of due) {
    // Claim atomically so overlapping cron runs never double-send.
    const claimed = await DailyProof.findOneAndUpdate(
      { _id: p._id, sentAt: null },
      { $set: { sentAt: now, expiresAt: new Date(now.getTime() + WINDOW_MS) } },
    );
    if (!claimed) continue;
    sent += await sendPush(p.userId, { title: "Prove it.", body: "Two minutes. One honest photo of a habit.", url: "/today?proof=1", tag: "daily-proof" });
  }

  return NextResponse.json({ ok: true, scheduled, due: due.length, sent });
}
