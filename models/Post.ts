import { Schema, model, models, type Model, type Types } from "mongoose";

export type PostType = "checkin" | "milestone" | "levelup" | "comeback" | "curve";
export type Visibility = "private" | "followers" | "public";

export interface IPost {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: PostType;
  payload: Record<string, unknown>;
  photoUrl: string | null;
  caption: string;
  visibility: Visibility;
  checkinId: Types.ObjectId | null;
  createdAt: Date;
}

const schema = new Schema<IPost>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["checkin", "milestone", "levelup", "comeback", "curve"], required: true },
  payload: { type: Schema.Types.Mixed, default: {} },
  photoUrl: { type: String, default: null },
  caption: { type: String, default: "", maxlength: 120 },
  visibility: { type: String, enum: ["private", "followers", "public"], default: "followers" },
  checkinId: { type: Schema.Types.ObjectId, default: null, index: true },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ visibility: 1, createdAt: -1, _id: -1 });
schema.index({ userId: 1, createdAt: -1, _id: -1 });

export const Post = (models.Post as Model<IPost>) || model<IPost>("Post", schema);
