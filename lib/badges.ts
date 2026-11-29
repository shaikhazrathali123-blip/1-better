import type { Types } from "mongoose";
import { Badge } from "@/models/Badge";

/** Award a badge once. Returns true if it was newly earned. */
export async function awardBadge(userId: Types.ObjectId | string, kind: string): Promise<boolean> {
  const res = await Badge.updateOne(
    { userId, kind },
    { $setOnInsert: { userId, kind, earnedAt: new Date() } },
    { upsert: true },
  );
  return res.upsertedCount > 0;
}

export async function revokeBadges(userId: Types.ObjectId | string, kinds: string[]) {
  if (kinds.length) await Badge.deleteMany({ userId, kind: { $in: kinds } });
}

export async function listBadges(userId: Types.ObjectId | string) {
  const rows = await Badge.find({ userId }).sort({ earnedAt: 1 }).lean();
  return rows.map((b) => ({ kind: b.kind, earnedAt: b.earnedAt.toISOString() }));
}
