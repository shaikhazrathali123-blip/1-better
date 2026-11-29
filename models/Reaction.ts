import { Schema, model, models, type Model, type Types } from "mongoose";
import { REACTION_KINDS, type ReactionKind } from "@/lib/reactions";

export interface IReaction {
  _id: Types.ObjectId;
  postId: Types.ObjectId;
  userId: Types.ObjectId;
  kind: ReactionKind;
  createdAt: Date;
}

const schema = new Schema<IReaction>({
  postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  kind: { type: String, enum: REACTION_KINDS, required: true },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ postId: 1, userId: 1, kind: 1 }, { unique: true });

export const Reaction = (models.Reaction as Model<IReaction>) || model<IReaction>("Reaction", schema);
