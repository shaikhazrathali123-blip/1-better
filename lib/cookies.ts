// Cookie names and options shared by route handlers, lib/auth.ts and middleware.ts.
// No DB or Node-only imports: middleware runs on the edge runtime.

export const SESSION_COOKIE = "session";
export const OAUTH_STATE_COOKIE = "oauth_state";
export const OAUTH_VERIFIER_COOKIE = "oauth_verifier";
/** A crew invite code remembered across sign-in and onboarding. */
export const INVITE_COOKIE = "crew_invite";
export const INVITE_TTL_SECONDS = 60 * 60 * 24 * 7;

export function inviteCookieOptions(maxAge = INVITE_TTL_SECONDS) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge };
}

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const OAUTH_COOKIE_TTL_SECONDS = 60 * 10; // 10 minutes

const OAUTH_COOKIE_PATH = "/api/auth/google";
const secure = process.env.NODE_ENV === "production";

export function sessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return { httpOnly: true, secure, sameSite: "lax" as const, path: "/", maxAge };
}

export function oauthCookieOptions(maxAge = OAUTH_COOKIE_TTL_SECONDS) {
  return { httpOnly: true, secure, sameSite: "lax" as const, path: OAUTH_COOKIE_PATH, maxAge };
}
