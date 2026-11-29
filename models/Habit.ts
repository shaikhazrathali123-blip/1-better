import { Schema, model, models, type Model, type Types } from "mongoose";
import type { Track } from "@/lib/presets";

export interface IHabit {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  track: Track;
  icon: string;
  stackAnchor: string;
  twoMinVersion: string;
  reminderTime: string | null; // "HH:mm" local
  lastReminderDate: string | null;
  active: boolean;
  order: number;
  copiedFromHabitId: Types.ObjectId | null;
  /** Set when the habit was added by joining a community challenge. */
  challengeKey: string | null;
  /** YYYY-MM-DD (user's timezone) the challenge was joined. */
  challengeJoined: string | null;
  createdAt: Date;
}

const schema = new Schema<IHabit>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true, maxlength: 60 },
  track: { type: String, enum: ["glow", "vital"], required: true },
  icon: { type: String, default: "Sparkles" },
  stackAnchor: { type: String, default: "", maxlength: 80 },
  twoMinVersion: { type: String, default: "", maxlength: 80 },
  reminderTime: { type: String, default: null },
  lastReminderDate: { type: String, default: null },
  active: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
  copiedFromHabitId: { type: Schema.Types.ObjectId, default: null },
  challengeKey: { type: String, default: null },
  challengeJoined: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ userId: 1, active: 1 });
schema.index({ challengeKey: 1, active: 1 });

export const Habit = (models.Habit as Model<IHabit>) || model<IHabit>("Habit", schema);
