import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IPushSubscription {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  createdAt: Date;
}

const schema = new Schema<IPushSubscription>({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  endpoint: { type: String, required: true, unique: true },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
  },
  createdAt: { type: Date, default: Date.now },
});

export const PushSubscriptionModel =
  (models.PushSubscription as Model<IPushSubscription>) ||
  model<IPushSubscription>("PushSubscription", schema);
