import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IStreak {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  current: number;
  longest: number;
  missesInRow: number;
  state: "alive" | "embers";
  lastActiveDate: string | null;
  totalDays: number;
  perHabit: Record<string, number>;
  updatedAt: Date;
}

const schema = new Schema<IStreak>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    current: { type: Number, default: 0 },
    longest: { type: Number, default: 0 },
    missesInRow: { type: Number, default: 0 },
    state: { type: String, enum: ["alive", "embers"], default: "alive" },
    lastActiveDate: { type: String, default: null },
    totalDays: { type: Number, default: 0 },
    perHabit: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: false, updatedAt: true }, minimize: false },
);

export const Streak = (models.Streak as Model<IStreak>) || model<IStreak>("Streak", schema);
