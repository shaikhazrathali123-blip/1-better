import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IReport {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  targetType: "post" | "user";
  targetId: Types.ObjectId;
  reason: string;
  createdAt: Date;
}

const schema = new Schema<IReport>({
  userId: { type: Schema.Types.ObjectId, required: true },
  targetType: { type: String, enum: ["post", "user"], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  reason: { type: String, required: true, maxlength: 280 },
  createdAt: { type: Date, default: Date.now },
});

export const Report = (models.Report as Model<IReport>) || model<IReport>("Report", schema);
