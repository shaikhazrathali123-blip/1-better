import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Types } from "mongoose";
import { connectDb } from "./db";
import { Session } from "@/models/Session";
import { User, type IUser } from "@/models/User";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, sessionCookieOptions } from "./cookies";

const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
const SLIDE_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // extend when < 7 days remain

/** Plain, serialisable user handed to app code and client components. */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  picture: string | null;
  /** Google photo available to restore (differs from, or replaces, a custom one). */
  googlePicture: string | null;
  pictureCustom: boolean;
  bio: string;
  timezone: string;
  identity: string;
  identityLevel: number;
  isPrivate: boolean;
  soundOn: boolean;
  theme: "system" | "dark" | "light";
  onboarded: boolean;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function toCurrentUser(u: IUser): CurrentUser {
  return {
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    picture: u.picture ?? null,
    googlePicture: u.googlePicture ?? null,
    pictureCustom: !!u.pictureCustom,
    bio: u.bio ?? "",
    timezone: u.timezone || "UTC",
    identity: u.identity ?? "",
    identityLevel: u.identityLevel ?? 0,
    isPrivate: !!u.isPrivate,
    soundOn: !!u.soundOn,
    theme: u.theme ?? "dark",
    onboarded: !!u.onboarded,
  };
}

/** Create a session row and return the raw token (only its hash is stored). */
export async function createSession(userId: Types.ObjectId, userAgent: string | null): Promise<string> {
  await connectDb();
  const token = randomBytes(32).toString("base64url");
  await Session.create({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    userAgent: userAgent?.slice(0, 512) ?? null,
  });
  return token;
}

export async function deleteSession(token: string): Promise<void> {
  await connectDb();
  await Session.deleteOne({ tokenHash: hashToken(token) });
}

/**
 * cookie → SHA-256 → valid session → user, or null.
 * Works in Server Components, Server Actions and route handlers.
 * Deduplicated per request with React `cache`.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;

  await connectDb();
  const now = Date.now();
  // The TTL monitor runs about once a minute, so filter on expiresAt as well.
  const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date(now) } }).lean();
  if (!session) return null;

  const user = await User.findById(session.userId).lean<IUser>();
  if (!user) {
    await Session.deleteOne({ _id: session._id });
    return null;
  }

  // Sliding expiry.
  if (session.expiresAt.getTime() - now < SLIDE_THRESHOLD_MS) {
    await Session.updateOne({ _id: session._id }, { $set: { expiresAt: new Date(now + SESSION_TTL_MS) } });
    try {
      store.set(SESSION_COOKIE, token, sessionCookieOptions());
    } catch {
      // Server Components can't set cookies; middleware refreshes the cookie's lifetime.
    }
  }

  return toCurrentUser(user);
});

/** Like getCurrentUser, but redirects to /login when there is no valid session. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** For Server Actions: throws instead of redirecting, so the client can handle it. */
export async function actionUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}
