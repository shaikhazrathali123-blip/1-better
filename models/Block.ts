import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IBlock {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  targetId: Types.ObjectId;
  createdAt: Date;
}

const schema = new Schema<IBlock>({
  userId: { type: Schema.Types.ObjectId, required: true },
  targetId: { type: Schema.Types.ObjectId, required: true, index: true },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ userId: 1, targetId: 1 }, { unique: true });

export const Block = (models.Block as Model<IBlock>) || model<IBlock>("Block", schema);
