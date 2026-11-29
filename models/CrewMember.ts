import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ICrewMember {
  _id: Types.ObjectId;
  crewId: Types.ObjectId;
  userId: Types.ObjectId;
  role: "owner" | "member";
  /** YYYY-MM-DD in the member's timezone. Days before this don't need their vote. */
  joinedDate: string;
  createdAt: Date;
}

const schema = new Schema<ICrewMember>({
  crewId: { type: Schema.Types.ObjectId, ref: "Crew", required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  role: { type: String, enum: ["owner", "member"], default: "member" },
  joinedDate: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ crewId: 1, userId: 1 }, { unique: true });
schema.index({ userId: 1 });

export const CrewMember = (models.CrewMember as Model<ICrewMember>) || model<ICrewMember>("CrewMember", schema);
