import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IBadge {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  kind: string;
  earnedAt: Date;
}

const schema = new Schema<IBadge>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  kind: { type: String, required: true },
  earnedAt: { type: Date, default: Date.now },
});
schema.index({ userId: 1, kind: 1 }, { unique: true });

export const Badge = (models.Badge as Model<IBadge>) || model<IBadge>("Badge", schema);
