import { Schema, model, models, type Model, type Types } from "mongoose";
import { REPLY_KINDS, type ReplyKind } from "@/lib/replies";

/** A preset reply on a post. Only the post's owner sees who replied. One per person per post. */
export interface IReply {
  _id: Types.ObjectId;
  postId: Types.ObjectId;
  userId: Types.ObjectId;
  kind: ReplyKind;
  createdAt: Date;
}

const schema = new Schema<IReply>({
  postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  kind: { type: String, enum: REPLY_KINDS, required: true },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ postId: 1, userId: 1 }, { unique: true });
schema.index({ userId: 1, createdAt: -1 });

export const Reply = (models.Reply as Model<IReply>) || model<IReply>("Reply", schema);
