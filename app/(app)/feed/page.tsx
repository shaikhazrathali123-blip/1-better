import type { Metadata } from "next";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { Checkin } from "@/models/Checkin";
import { Follow } from "@/models/Follow";
import { getCommunityData } from "@/lib/community";
import { FeedView } from "./FeedView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Circle" };

export default async function FeedPage() {
  const user = await requireUser();
  await connectDb();
  // The feed unlocks after today's first vote. Your people are always visible.
  const me = new Types.ObjectId(user.id);
  const [unlocked, community, followingCount] = await Promise.all([
    Checkin.exists({ userId: me, date: todayIn(user.timezone) }),
    getCommunityData(user.id, user.timezone),
    Follow.countDocuments({ followerId: me, status: "accepted" }),
  ]);
  return <FeedView unlocked={!!unlocked} community={community} followingCount={followingCount} />;
}
