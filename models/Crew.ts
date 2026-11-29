import { Schema, model, models, type Model, type Types } from "mongoose";

/** A small accountability group (3–8 people) that shares one streak. */
export interface ICrew {
  _id: Types.ObjectId;
  name: string;
  ownerId: Types.ObjectId;
  inviteCode: string;
  /** YYYY-MM-DD in the creator's timezone; the crew streak never looks earlier. */
  createdDate: string;
  longest: number;
  createdAt: Date;
}

const schema = new Schema<ICrew>({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  inviteCode: { type: String, required: true, unique: true },
  createdDate: { type: String, required: true },
  longest: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

export const Crew = (models.Crew as Model<ICrew>) || model<ICrew>("Crew", schema);
