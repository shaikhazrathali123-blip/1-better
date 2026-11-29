import { Schema, model, models, type Model, type Types } from "mongoose";

export interface WrappedStats {
  daysShownUp: number;
  habitsDone: number;
  twoMinSaves: number;
  bestHabit: string | null;
  streakStart: number;
  streakEnd: number;
  curveStart: number;
  curveEnd: number;
  proofs: number;
  reactions: number;
  neverMissedTwice: boolean;
  line: string;
  /** Community chapter (missing on recaps built before crews existed). */
  together?: {
    crewName: string | null;
    crewAllInDays: number;
    crewVotes: number;
    cheersSent: number;
    nudgesSent: number;
  };
}

export interface IWrapped {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  weekStart: string; // Monday, YYYY-MM-DD
  stats: WrappedStats;
  createdAt: Date;
}

const schema = new Schema<IWrapped>({
  userId: { type: Schema.Types.ObjectId, required: true },
  weekStart: { type: String, required: true },
  stats: { type: Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ userId: 1, weekStart: 1 }, { unique: true });

export const Wrapped = (models.Wrapped as Model<IWrapped>) || model<IWrapped>("Wrapped", schema);
