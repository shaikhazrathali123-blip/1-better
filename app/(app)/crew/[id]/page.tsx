import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { summarizeCrew } from "@/lib/crews";
import { isObjectId } from "@/lib/social";
import { Crew, type ICrew } from "@/models/Crew";
import { CrewMember } from "@/models/CrewMember";
import { CrewView } from "./CrewView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Crew" };

/** Members only: a crew page is never visible to outsiders. */
export default async function CrewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!isObjectId(id)) notFound();
  await connectDb();
  const isMember = await CrewMember.exists({ crewId: new Types.ObjectId(id), userId: new Types.ObjectId(user.id) });
  if (!isMember) notFound();
  const crew = await Crew.findById(id).lean<ICrew>();
  if (!crew) notFound();
  const summary = await summarizeCrew(crew, user.id, user.timezone);
  return <CrewView crew={summary} />;
}
