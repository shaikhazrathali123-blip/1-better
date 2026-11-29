import type { Metadata } from "next";
import { Types } from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { INVITE_CODE_RE } from "@/lib/crews";
import { Crew, type ICrew } from "@/models/Crew";
import { CrewMember } from "@/models/CrewMember";
import { User, type IUser } from "@/models/User";
import { JoinView } from "./JoinView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Join a crew", robots: { index: false } };

/**
 * Public invite page. Shows only the crew's name, its size and the
 * inviter's first name, never members' details or activity.
 */
export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getCurrentUser().catch(() => null);
  let crew: ICrew | null = null;
  if (INVITE_CODE_RE.test(code)) {
    await connectDb();
    crew = await Crew.findOne({ inviteCode: code }).lean<ICrew>();
  }
  if (!crew) return <JoinView state="invalid" code={code} />;

  const [owner, size, isMember] = await Promise.all([
    User.findById(crew.ownerId, { name: 1 }).lean<IUser>(),
    CrewMember.countDocuments({ crewId: crew._id }),
    user ? CrewMember.exists({ crewId: crew._id, userId: new Types.ObjectId(user.id) }) : null,
  ]);
  const preview = {
    id: crew._id.toString(),
    name: crew.name,
    size,
    full: size >= 8,
    inviter: owner?.name.split(/\s+/)[0] ?? "A friend",
  };
  const state = !user ? "signed-out" : !user.onboarded ? "onboarding" : isMember ? "member" : "ready";
  return <JoinView state={state} code={code} crew={preview} />;
}
