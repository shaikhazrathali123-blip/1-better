import "server-only";
import { Types } from "mongoose";
import { Mute } from "@/models/Mute";
import { SocialEvent, type SocialKind } from "@/models/SocialEvent";
import { User, type IUser } from "@/models/User";
import { todayIn, zonedInstant } from "./dates";
import { sendPush } from "./push";
import { isBlockedBetween } from "./social";

/** Social pushes per person per local day (the evening digest is separate). */
export const DAILY_SOCIAL_PUSH_CAP = 3;

export interface SocialEventInput {
  toId: Types.ObjectId | string;
  fromId?: Types.ObjectId | string | null;
  kind: SocialKind;
  text: string;
  url?: string;
  /** One event per key, ever. Use it for one-per-day events. */
  key?: string;
  postId?: Types.ObjectId | string | null;
  /** Send right away (within the daily cap). Without it, the event waits for the digest or the inbox. */
  push?: { title: string; body: string };
}

const toOid = (id: Types.ObjectId | string) => (typeof id === "string" ? new Types.ObjectId(id) : id);

/**
 * Record a social event in the recipient's activity inbox and, if asked,
 * push it. Never notifies yourself, or someone who blocked or muted you.
 * Returns false when the event was a duplicate or not allowed.
 */
export async function recordSocialEvent(input: SocialEventInput): Promise<boolean> {
  const toId = toOid(input.toId);
  const fromId = input.fromId ? toOid(input.fromId) : null;
  if (fromId) {
    if (fromId.equals(toId)) return false;
    if (await isBlockedBetween(fromId.toString(), toId.toString())) return false;
    if (await Mute.exists({ userId: toId, targetId: fromId })) return false;
  }

  let eventId: Types.ObjectId;
  try {
    const e = await SocialEvent.create({
      toId,
      fromId,
      kind: input.kind,
      text: input.text.slice(0, 200),
      url: input.url ?? "/feed",
      key: input.key ?? null,
      postId: input.postId ? toOid(input.postId) : null,
    });
    eventId = e._id;
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return false;
    throw err;
  }

  if (input.push) await pushWithinCap(toId, eventId, { ...input.push, url: input.url ?? "/feed", tag: input.kind });
  return true;
}

async function pushWithinCap(
  toId: Types.ObjectId,
  eventId: Types.ObjectId,
  payload: { title: string; body: string; url: string; tag: string },
) {
  const user = await User.findById(toId, { timezone: 1, isDemo: 1 }).lean<IUser>();
  if (!user || user.isDemo) return;
  const dayStart = zonedInstant(todayIn(user.timezone), "00:00", user.timezone);
  const sentToday = await SocialEvent.countDocuments({
    toId,
    pushedAt: { $gte: dayStart },
    kind: { $nin: ["reaction", "reply"] },
  });
  if (sentToday >= DAILY_SOCIAL_PUSH_CAP) return;
  await SocialEvent.updateOne({ _id: eventId }, { $set: { pushedAt: new Date() } });
  await sendPush(toId, payload);
}

/** Remove a keyed event that hasn't been pushed yet (e.g. a reaction that was taken back). */
export async function retractSocialEvent(key: string) {
  await SocialEvent.deleteOne({ key, pushedAt: null });
}
