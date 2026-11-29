import "server-only";
import webpush from "web-push";
import type { Types } from "mongoose";
import { PushSubscriptionModel } from "@/models/PushSubscription";

let configured: boolean | null = null;

function configure(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";
  configured = !!(pub && priv);
  if (configured) webpush.setVapidDetails(subject, pub!, priv!);
  else console.warn("[push] VAPID keys missing; push notifications are disabled.");
  return configured;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

/** Send to every subscription of a user. Prunes dead endpoints. Returns # delivered. */
export async function sendPush(userId: Types.ObjectId | string, payload: PushPayload): Promise<number> {
  if (!configure()) return 0;
  const subs = await PushSubscriptionModel.find({ userId }).lean();
  let delivered = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: s.keys },
          JSON.stringify({ ...payload, url: payload.url ?? "/today" }),
          { TTL: 60 * 60, urgency: "normal" },
        );
        delivered++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await PushSubscriptionModel.deleteOne({ _id: s._id });
        else console.error("[push] send failed", status ?? err);
      }
    }),
  );
  return delivered;
}
