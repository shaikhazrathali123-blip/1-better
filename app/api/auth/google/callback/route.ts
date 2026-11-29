import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { googleConfig } from "@/lib/env";
import { createSession } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { User, type IUser } from "@/models/User";
import { INVITE_CODE_RE } from "@/lib/crews";
import {
  INVITE_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  SESSION_COOKIE,
  oauthCookieOptions,
  sessionCookieOptions,
} from "@/lib/cookies";

export const dynamic = "force-dynamic";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_ISSUERS = ["accounts.google.com", "https://accounts.google.com"];
// jose caches the key set and refetches when Google rotates keys.
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function clearOAuthCookies(res: NextResponse) {
  res.cookies.set(OAUTH_STATE_COOKIE, "", oauthCookieOptions(0));
  res.cookies.set(OAUTH_VERIFIER_COOKIE, "", oauthCookieOptions(0));
}

export async function GET(request: NextRequest) {
  const fail = (reason: string) => {
    const res = NextResponse.redirect(new URL(`/login?error=${reason}`, request.url));
    clearOAuthCookies(res);
    return res;
  };

  const params = request.nextUrl.searchParams;
  if (params.get("error")) return fail("access_denied");

  // 1. state must match the cookie set by /api/auth/google.
  const code = params.get("code");
  const state = params.get("state");
  const cookieState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const codeVerifier = request.cookies.get(OAUTH_VERIFIER_COOKIE)?.value;
  if (!code || !state || !cookieState || !codeVerifier || !safeEqual(state, cookieState)) {
    return fail("state");
  }

  const { clientId, clientSecret, redirectUri } = googleConfig();

  // 2. Exchange the code + PKCE verifier for tokens.
  let idToken: string;
  try {
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: codeVerifier,
      }),
      cache: "no-store",
    });
    if (!tokenRes.ok) {
      console.error("Google token exchange failed:", tokenRes.status, await tokenRes.text());
      return fail("token");
    }
    const json = (await tokenRes.json()) as { id_token?: unknown };
    // access_token / refresh_token are deliberately dropped: identity only.
    if (typeof json.id_token !== "string") return fail("token");
    idToken = json.id_token;
  } catch (err) {
    console.error("Google token exchange error:", err);
    return fail("token");
  }

  // 3. Verify the ID token: signature (JWKS), iss, aud, exp (jose checks exp by default).
  let claims: { sub: string; email: string; name: string; picture: string | null };
  try {
    const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
      issuer: GOOGLE_ISSUERS,
      audience: clientId,
      algorithms: ["RS256"],
    });
    if (payload.email_verified !== true) return fail("email_unverified");
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") return fail("id_token");
    const email = payload.email.toLowerCase();
    claims = {
      sub: payload.sub,
      email,
      name: (typeof payload.name === "string" && payload.name.trim()) || email.split("@")[0]!,
      picture: typeof payload.picture === "string" ? payload.picture : null,
    };
  } catch (err) {
    console.error("Google ID token verification failed:", err);
    return fail("id_token");
  }

  // 4. Upsert the user by googleId.
  let user: IUser | null;
  try {
    await connectDb();
    user = await User.findOneAndUpdate(
      { googleId: claims.sub },
      {
        $set: { email: claims.email, googlePicture: claims.picture },
        // Name and photo are only set on first sign-in so the user's edits stick.
        $setOnInsert: { googleId: claims.sub, name: claims.name.slice(0, 60), picture: claims.picture },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean<IUser>();
    // Keep following the Google photo until the user picks their own.
    if (user && !user.pictureCustom && user.picture !== claims.picture) {
      await User.updateOne({ _id: user._id }, { $set: { picture: claims.picture } });
      user.picture = claims.picture;
    }
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return fail("email_in_use");
    console.error("User upsert failed:", err);
    return fail("server");
  }
  if (!user) return fail("server");

  // 5. Session + cookie.
  const token = await createSession(user._id, request.headers.get("user-agent"));
  // A remembered crew invite takes priority once the person is set up.
  const invite = request.cookies.get(INVITE_COOKIE)?.value;
  const next = !user.onboarded ? "/onboarding" : invite && INVITE_CODE_RE.test(invite) ? `/join/${invite}` : "/today";
  const res = NextResponse.redirect(new URL(next, request.url));
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  clearOAuthCookies(res);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
