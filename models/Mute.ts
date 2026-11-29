import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IMute {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  targetId: Types.ObjectId;
  createdAt: Date;
}

const schema = new Schema<IMute>({
  userId: { type: Schema.Types.ObjectId, required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ userId: 1, targetId: 1 }, { unique: true });

export const Mute = (models.Mute as Model<IMute>) || model<IMute>("Mute", schema);
