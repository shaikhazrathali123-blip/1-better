import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/cookies";

/**
 * Cheap gate: only checks that the `session` cookie exists.
 * Real validation happens server-side in getCurrentUser()/requireUser().
 */
export function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }
  // Keep the cookie lifetime in step with the sliding DB expiry, on full page
  // loads only. Setting cookies on Server Action / RSC requests would make
  // Next.js refresh the current route after every action.
  const isDocument = request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html") && !request.headers.has("rsc");
  if (!isDocument) return NextResponse.next();
  const res = NextResponse.next();
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}

export const config = {
  // App routes only. Public: login, crew invite pages, auth + cron + og + pwa APIs, offline page,
  // dev design page, service worker, manifest, icons and static files.
  matcher: [
    "/((?!login|offline|design|join/|api/invite/|api/auth|api/cron|api/og|api/pwa|_next/static|_next/image|sw.js|swe-worker|manifest.webmanifest|icon|apple-icon|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|js|map|txt)$).*)",
  ],
};
