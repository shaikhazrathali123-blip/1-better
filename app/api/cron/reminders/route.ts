import { NextResponse, type NextRequest } from "next/server";
import { connectDb } from "@/lib/db";
import { cronGuard } from "@/lib/cron";
import { localParts } from "@/lib/dates";
import { sendPush } from "@/lib/push";
import { Habit, type IHabit } from "@/models/Habit";
import { Checkin } from "@/models/Checkin";
import { User, type IUser } from "@/models/User";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Every 15 min: send habit reminders that fell due in the last 15 minutes, once per day. */
export async function GET(request: NextRequest) {
  const denied = cronGuard(request);
  if (denied) return denied;
  await connectDb();
  const now = new Date();
  let sent = 0;

  const habits = Habit.find({ active: true, reminderTime: { $ne: null } }).lean<IHabit[]>().cursor();
  const tzCache = new Map<string, string>();
  for await (const h of habits) {
    const uid = h.userId.toString();
    if (!tzCache.has(uid)) {
      const u = await User.findById(h.userId, { timezone: 1 }).lean<IUser>();
      tzCache.set(uid, u?.timezone ?? "UTC");
    }
    const { date, hour, minute } = localParts(tzCache.get(uid)!, now);
    const nowMin = hour * 60 + minute;
    const at = toMin(h.reminderTime!);
    if (at > nowMin || nowMin - at >= 15 || h.lastReminderDate === date) continue;
    if (await Checkin.exists({ habitId: h._id, date })) continue;

    const claimed = await Habit.findOneAndUpdate({ _id: h._id, lastReminderDate: { $ne: date } }, { $set: { lastReminderDate: date } });
    if (!claimed) continue;
    const body = h.stackAnchor ? `After you ${h.stackAnchor}. ${h.twoMinVersion ? `Even “${h.twoMinVersion}” counts.` : ""}` : "Just 2 minutes counts.";
    sent += await sendPush(h.userId, { title: h.title, body: body.trim(), url: "/today", tag: `habit-${h._id}` });
  }
  return NextResponse.json({ ok: true, sent });
}
