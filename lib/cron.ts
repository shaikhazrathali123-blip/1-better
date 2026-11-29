import "server-only";
import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { FEATURES } from "@/lib/features";

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. */
export function cronGuard(request: NextRequest): NextResponse | null {
  // MVP: cron jobs disabled (see lib/features.ts).
  if (!FEATURES.CRON_JOBS) return NextResponse.json({ error: "disabled" }, { status: 404 });
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const ok =
    !!secret &&
    header.length === expected.length &&
    timingSafeEqual(Buffer.from(header), Buffer.from(expected));
  return ok ? null : NextResponse.json({ error: "unauthorized" }, { status: 401 });
}
