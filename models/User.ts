import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IUser {
  _id: Types.ObjectId;
  googleId: string;
  email: string;
  name: string;
  picture: string | null;
  /** Latest photo from Google, kept so "Use Google photo" can restore it. */
  googlePicture: string | null;
  /** True once the user uploads or removes a photo: sign-in then stops overwriting it. */
  pictureCustom: boolean;
  bio: string;
  timezone: string;
  identity: string;
  identityLevel: number;
  isPrivate: boolean;
  soundOn: boolean;
  theme: "system" | "dark" | "light";
  onboarded: boolean;
  isDemo: boolean;
  /**
   * Opt-in "people nearby". A coarse point (snapped to a ~2 km grid, never the
   * exact position) and when it was last refreshed. null = feature off.
   */
  nearbyPoint: { type: "Point"; coordinates: [number, number] } | null;
  nearbyAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IUser>(
  {
    googleId: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    picture: { type: String, default: null },
    googlePicture: { type: String, default: null },
    pictureCustom: { type: Boolean, default: false },
    bio: { type: String, default: "", maxlength: 160 },
    timezone: { type: String, default: "UTC" },
    identity: { type: String, default: "", maxlength: 120 },
    identityLevel: { type: Number, default: 0 },
    isPrivate: { type: Boolean, default: false },
    soundOn: { type: Boolean, default: false },
    theme: { type: String, enum: ["system", "dark", "light"], default: "dark" },
    onboarded: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
    nearbyPoint: {
      type: new Schema({ type: { type: String, enum: ["Point"], required: true }, coordinates: { type: [Number], required: true } }, { _id: false }),
      default: null,
    },
    nearbyAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// 2dsphere indexes skip documents without the field, so only opted-in users are indexed.
schema.index({ nearbyPoint: "2dsphere" });

export const User = (models.User as Model<IUser>) || model<IUser>("User", schema);
