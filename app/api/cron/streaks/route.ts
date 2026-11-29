import { NextResponse, type NextRequest } from "next/server";
import { connectDb } from "@/lib/db";
import { cronGuard } from "@/lib/cron";
import { localParts } from "@/lib/dates";
import { recomputeStreak } from "@/lib/streaks";
import { sendPush } from "@/lib/push";
import { notifyEmbers } from "@/lib/community";
import { User, type IUser } from "@/models/User";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Hourly: for users whose local day just ended (local hour 0), apply
 * never-miss-twice. One miss → embers + a gentle nudge (and their crew is
 * told, so they can send a 🫂); two → reset.
 */
export async function GET(request: NextRequest) {
  const denied = cronGuard(request);
  if (denied) return denied;
  await connectDb();
  const now = new Date();
  let checked = 0;
  let embers = 0;

  const users = User.find({ onboarded: true }, { timezone: 1, isDemo: 1, name: 1 }).lean<IUser[]>().cursor();
  for await (const u of users) {
    const local = localParts(u.timezone, now);
    if (local.hour !== 0) continue;
    const snap = await recomputeStreak(u._id, u.timezone);
    checked++;
    if (snap.missesInRow === 1 && !u.isDemo) {
      embers++;
      await sendPush(u._id, { title: "One miss is human.", body: "Come back today 🫂 Your flame is still glowing.", url: "/today", tag: "embers" });
    }
    // Their crew and partners can send support (only for a streak worth saving).
    if (snap.missesInRow === 1 && snap.current > 0) {
      try {
        await notifyEmbers(u, local.date);
      } catch (err) {
        console.error("[community] notifyEmbers failed", err);
      }
    }
  }
  return NextResponse.json({ ok: true, checked, embers });
}
