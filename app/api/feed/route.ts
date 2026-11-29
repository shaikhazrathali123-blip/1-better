import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { getFeedPage, getProfilePosts } from "@/lib/feed";

export const dynamic = "force-dynamic";

const Query = z.object({
  tab: z.enum(["following", "discover", "profile"]).default("discover"),
  cursor: z.string().max(200).optional(),
  author: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
});

/** Cursor-paginated feed (createdAt + _id). Used by SWR on the client. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const parsed = Query.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await connectDb();
  const { tab, cursor, author } = parsed.data;
  const page =
    tab === "profile"
      ? author
        ? await getProfilePosts(user.id, author, cursor)
        : { posts: [], nextCursor: null }
      : await getFeedPage({ viewerId: user.id, tab, cursor });
  return NextResponse.json(page, { headers: { "Cache-Control": "private, no-store" } });
}
