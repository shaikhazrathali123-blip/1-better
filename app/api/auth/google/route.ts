import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { googleConfig } from "@/lib/env";
import { OAUTH_STATE_COOKIE, OAUTH_VERIFIER_COOKIE, oauthCookieOptions } from "@/lib/cookies";

export const dynamic = "force-dynamic";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";

export async function GET() {
  const { clientId, redirectUri } = googleConfig();

  const state = randomBytes(32).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url"); // 43 chars, within RFC 7636's 43–128
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");

  const url = new URL(GOOGLE_AUTH_URL);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_STATE_COOKIE, state, oauthCookieOptions());
  res.cookies.set(OAUTH_VERIFIER_COOKIE, codeVerifier, oauthCookieOptions());
  res.headers.set("Cache-Control", "no-store");
  return res;
}
