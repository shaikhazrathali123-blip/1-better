import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { getStreak } from "@/lib/streaks";
import { listBadges } from "@/lib/badges";
import { archetypeFor, levelName } from "@/lib/identity";
import { isBlockedBetween, isObjectId, relationship } from "@/lib/social";
import { User, type IUser } from "@/models/User";
import { Mute } from "@/models/Mute";
import { Block } from "@/models/Block";
import { canReach, votedToday } from "@/lib/community";
import { ProfileView } from "./ProfileView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireUser();
  const { id } = await params;
  if (!isObjectId(id)) notFound();
  await connectDb();
  const user = await User.findById(id).lean<IUser>();
  if (!user || !user.onboarded) notFound();

  const self = viewer.id === id;
  const iBlocked = !self && (await Block.exists({ userId: viewer.id, targetId: id }));
  if (!self && !iBlocked && (await isBlockedBetween(viewer.id, id))) notFound();

  const [streak, badges, rel, muted] = await Promise.all([
    getStreak(id),
    listBadges(id),
    relationship(viewer.id, id),
    self ? null : Mute.exists({ userId: viewer.id, targetId: id }),
  ]);
  const canSeeDetails = self || !user.isPrivate || rel === "following";
  const reach = !self && !iBlocked && (await canReach(viewer.id, id));
  const support = reach ? { votedToday: await votedToday(id), embers: streak.state === "embers" } : null;

  return (
    <ProfileView
      profile={{
        id,
        name: user.name,
        picture: user.picture,
        bio: user.bio,
        isPrivate: user.isPrivate,
        statement: user.identity,
      }}
      self={self}
      relationship={rel}
      muted={!!muted}
      blocked={!!iBlocked}
      canSeeDetails={canSeeDetails}
      support={support}
      streak={streak}
      badges={badges}
      card={{
        archetype: archetypeFor(user.identity),
        level: user.identityLevel,
        levelName: levelName(user.identityLevel),
        day: Math.max(1, streak.totalDays),
        streak: streak.current,
        name: user.name,
        statement: user.identity,
        state: streak.state,
      }}
    />
  );
}
