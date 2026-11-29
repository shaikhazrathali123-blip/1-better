import type { Metadata } from "next";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { Checkin } from "@/models/Checkin";
import { getCommunityData } from "@/lib/community";
import { FeedView } from "./FeedView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Feed" };

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  await connectDb();
  const { tab } = await searchParams;
  // The feed unlocks after today's first vote. The Together tab is always open.
  const [unlocked, community] = await Promise.all([
    Checkin.exists({ userId: new Types.ObjectId(user.id), date: todayIn(user.timezone) }),
    getCommunityData(user.id, user.timezone),
  ]);
  const initialTab = tab === "following" || tab === "discover" ? tab : "together";
  return <FeedView unlocked={!!unlocked} community={community} initialTab={initialTab} />;
}
