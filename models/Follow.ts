import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IFollow {
  _id: Types.ObjectId;
  followerId: Types.ObjectId;
  followingId: Types.ObjectId;
  status: "pending" | "accepted";
  createdAt: Date;
}

const schema = new Schema<IFollow>({
  followerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  followingId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "accepted"], default: "accepted" },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ followerId: 1, followingId: 1 }, { unique: true });
schema.index({ followingId: 1, status: 1 });

export const Follow = (models.Follow as Model<IFollow>) || model<IFollow>("Follow", schema);
