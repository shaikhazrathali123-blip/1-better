import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ISession {
  _id: Types.ObjectId;
  tokenHash: string;
  userId: Types.ObjectId;
  expiresAt: Date;
  userAgent: string | null;
  createdAt: Date;
}

const schema = new Schema<ISession>({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  expiresAt: { type: Date, required: true },
  userAgent: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
});
// TTL: MongoDB deletes the session once expiresAt passes.
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = (models.Session as Model<ISession>) || model<ISession>("Session", schema);
