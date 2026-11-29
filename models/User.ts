import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IUser {
  _id: Types.ObjectId;
  googleId: string;
  email: string;
  name: string;
  picture: string | null;
  bio: string;
  timezone: string;
  identity: string;
  identityLevel: number;
  isPrivate: boolean;
  soundOn: boolean;
  theme: "system" | "dark" | "light";
  onboarded: boolean;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IUser>(
  {
    googleId: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    picture: { type: String, default: null },
    bio: { type: String, default: "", maxlength: 160 },
    timezone: { type: String, default: "UTC" },
    identity: { type: String, default: "", maxlength: 120 },
    identityLevel: { type: Number, default: 0 },
    isPrivate: { type: Boolean, default: false },
    soundOn: { type: Boolean, default: false },
    theme: { type: String, enum: ["system", "dark", "light"], default: "dark" },
    onboarded: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const User = (models.User as Model<IUser>) || model<IUser>("User", schema);
