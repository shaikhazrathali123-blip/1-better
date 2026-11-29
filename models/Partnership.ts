import { Schema, model, models, type Model, type Types } from "mongoose";

/**
 * Habit partners: two people doing the same habit together. The requester
 * copies the partner's habit and asks to pair; the partner accepts.
 */
export interface IPartnership {
  _id: Types.ObjectId;
  requesterId: Types.ObjectId;
  requesterHabitId: Types.ObjectId;
  partnerId: Types.ObjectId;
  partnerHabitId: Types.ObjectId;
  title: string;
  status: "pending" | "active";
  createdAt: Date;
}

const schema = new Schema<IPartnership>({
  requesterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  requesterHabitId: { type: Schema.Types.ObjectId, ref: "Habit", required: true },
  partnerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  partnerHabitId: { type: Schema.Types.ObjectId, ref: "Habit", required: true },
  title: { type: String, required: true, maxlength: 60 },
  status: { type: String, enum: ["pending", "active"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ requesterHabitId: 1, partnerHabitId: 1 }, { unique: true });
schema.index({ requesterId: 1, status: 1 });
schema.index({ partnerId: 1, status: 1 });

export const Partnership = (models.Partnership as Model<IPartnership>) || model<IPartnership>("Partnership", schema);
