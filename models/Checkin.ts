import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ICheckin {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  habitId: Types.ObjectId;
  date: string; // YYYY-MM-DD in the user's timezone
  isTwoMin: boolean;
  photoUrl: string | null;
  caption: string;
  awarded: string[]; // badge kinds earned by this check-in (revoked on undo)
  createdAt: Date;
}

const schema = new Schema<ICheckin>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  habitId: { type: Schema.Types.ObjectId, ref: "Habit", required: true },
  date: { type: String, required: true },
  isTwoMin: { type: Boolean, default: false },
  photoUrl: { type: String, default: null },
  caption: { type: String, default: "", maxlength: 120 },
  awarded: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ habitId: 1, date: 1 }, { unique: true });
schema.index({ userId: 1, date: 1 });

export const Checkin = (models.Checkin as Model<ICheckin>) || model<ICheckin>("Checkin", schema);
