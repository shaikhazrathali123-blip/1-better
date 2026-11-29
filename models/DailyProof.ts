import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IDailyProof {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  date: string;
  scheduledAt: Date;
  sentAt: Date | null;
  expiresAt: Date | null;
  completed: boolean;
}

const schema = new Schema<IDailyProof>({
  userId: { type: Schema.Types.ObjectId, required: true },
  date: { type: String, required: true },
  scheduledAt: { type: Date, required: true },
  sentAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  completed: { type: Boolean, default: false },
});
schema.index({ userId: 1, date: 1 }, { unique: true });
schema.index({ sentAt: 1, scheduledAt: 1 });

export const DailyProof =
  (models.DailyProof as Model<IDailyProof>) || model<IDailyProof>("DailyProof", schema);
