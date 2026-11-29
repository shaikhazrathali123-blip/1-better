import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Signed Cloudinary upload params. The browser uploads directly to
 * Cloudinary; only the resulting URL is stored in MongoDB.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret) return NextResponse.json({ error: "uploads not configured" }, { status: 503 });

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const kind = new URL(request.url).searchParams.get("kind");
  const folder = kind === "avatar" ? `avatars/${user.id}` : `proofs/${user.id}`;
  // Cloudinary signature: SHA-1 of the sorted params + API secret.
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  return NextResponse.json({ cloudName, apiKey, timestamp, signature, folder }, { headers: { "Cache-Control": "no-store" } });
}
