import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { getFriendsData, searchPeople } from "@/lib/friends";

export const dynamic = "force-dynamic";

const Query = z.object({ q: z.string().trim().max(60).optional() });

/** Find Friends: suggestions, follow-backs, nearby and friends; or a name search with ?q=. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const parsed = Query.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await connectDb();
  const q = parsed.data.q;
  const body = q && q.length >= 2 ? { results: await searchPeople(user.id, q) } : await getFriendsData(user.id);
  return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
