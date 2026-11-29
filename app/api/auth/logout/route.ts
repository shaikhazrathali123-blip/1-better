import { NextResponse, type NextRequest } from "next/server";
import { deleteSession } from "@/lib/auth";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/cookies";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);

  // 303 so the browser follows with a GET.
  const res = NextResponse.redirect(new URL("/login", request.url), 303);
  res.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  return res;
}
