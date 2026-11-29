import { NextResponse, type NextRequest } from "next/server";
import { connectDb } from "@/lib/db";
import { cronGuard } from "@/lib/cron";
import { localParts } from "@/lib/dates";
import { sendPush } from "@/lib/push";
import { SocialEvent, type SocialKind } from "@/models/SocialEvent";
import { User, type IUser } from "@/models/User";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DIGEST_HOUR = 20;
const DIGEST_KINDS: SocialKind[] = ["reaction", "reply"];

/**
 * Hourly: at 20:00 local time, roll the day's reactions and replies into
 * one push ("Your circle cheered you on"), instead of one per reaction.
 */
export async function GET(request: NextRequest) {
  const denied = cronGuard(request);
  if (denied) return denied;
  await connectDb();
  const now = new Date();
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  let sent = 0;

  const recipients = await SocialEvent.distinct("toId", { kind: { $in: DIGEST_KINDS }, pushedAt: null, createdAt: { $gte: since } });
  for (const toId of recipients) {
    const u = await User.findById(toId, { timezone: 1, isDemo: 1 }).lean<IUser>();
    if (!u || u.isDemo || localParts(u.timezone, now).hour !== DIGEST_HOUR) continue;
    const filter = { toId, kind: { $in: DIGEST_KINDS }, pushedAt: null, createdAt: { $gte: since } };
    const events = await SocialEvent.find(filter, { kind: 1, fromId: 1 }).lean();
    if (!events.length) continue;
    const people = new Set(events.map((e) => e.fromId?.toString()).filter(Boolean)).size;
    const reactions = events.filter((e) => e.kind === "reaction").length;
    const replies = events.length - reactions;
    const parts = [reactions && `${reactions} ${reactions === 1 ? "cheer" : "cheers"}`, replies && `${replies} ${replies === 1 ? "reply" : "replies"}`].filter(Boolean);
    await SocialEvent.updateMany({ _id: { $in: events.map((e) => e._id) } }, { $set: { pushedAt: now } });
    await sendPush(toId, {
      title: "Your circle cheered you on 🔥",
      body: `${parts.join(" and ")} from ${people} ${people === 1 ? "person" : "people"} today.`,
      url: "/feed?tab=together",
      tag: "social-digest",
    });
    sent++;
  }
  return NextResponse.json({ ok: true, sent });
}
