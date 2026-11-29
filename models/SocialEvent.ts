import { Schema, model, models, type Model, type Types } from "mongoose";

export type SocialKind =
  | "reaction" // batched into the evening digest
  | "reply" // batched into the evening digest
  | "nudge" // "hasn't voted yet": immediate push
  | "hug" // support for someone on embers: immediate push
  | "crew_last" // you're the last one in your crew today
  | "crew_join" // someone joined your crew
  | "embers" // a crew mate or partner is on embers
  | "partner_request"
  | "partner_accept"
  | "partner_done" // your partner did your shared habit
  | "follow" // someone followed you
  | "follow_request"; // someone asked to follow your private account

/**
 * Activity inbox + push ledger. `key` de-duplicates one-per-day events
 * (e.g. one nudge per pair per day). `pushedAt` drives the daily cap.
 */
export interface ISocialEvent {
  _id: Types.ObjectId;
  toId: Types.ObjectId;
  fromId: Types.ObjectId | null;
  kind: SocialKind;
  text: string;
  url: string;
  key: string | null;
  postId: Types.ObjectId | null;
  pushedAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
}

const schema = new Schema<ISocialEvent>({
  toId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  fromId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  kind: { type: String, required: true },
  text: { type: String, default: "", maxlength: 200 },
  url: { type: String, default: "/feed" },
  key: { type: String, default: null },
  postId: { type: Schema.Types.ObjectId, default: null },
  pushedAt: { type: Date, default: null },
  readAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ toId: 1, createdAt: -1 });
schema.index({ toId: 1, pushedAt: 1 });
// One event per key (sparse: most events have no key).
schema.index({ key: 1 }, { unique: true, partialFilterExpression: { key: { $type: "string" } } });

export const SocialEvent = (models.SocialEvent as Model<ISocialEvent>) || model<ISocialEvent>("SocialEvent", schema);
