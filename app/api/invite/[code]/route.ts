import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { INVITE_COOKIE, inviteCookieOptions } from "@/lib/cookies";
import { INVITE_CODE_RE } from "@/lib/crews";

export const dynamic = "force-dynamic";

/**
 * Remember a crew invite across sign-in and onboarding, then send the
 * person on: Google sign-in, onboarding, or straight back to the invite.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!INVITE_CODE_RE.test(code)) return NextResponse.redirect(new URL("/login", request.url));
  const user = await getCurrentUser().catch(() => null);
  const next = !user ? "/api/auth/google" : !user.onboarded ? "/onboarding" : `/join/${code}`;
  const res = NextResponse.redirect(new URL(next, request.url));
  res.cookies.set(INVITE_COOKIE, code, inviteCookieOptions());
  res.headers.set("Cache-Control", "no-store");
  return res;
}
