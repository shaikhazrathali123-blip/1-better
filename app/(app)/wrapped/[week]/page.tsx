import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { todayIn, weekStartOf } from "@/lib/dates";
import { buildWrapped } from "@/lib/wrapped";
import { Wrapped } from "@/models/Wrapped";
import { WrappedStories } from "@/components/WrappedStories";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Weekly Wrapped" };

export default async function WrappedPage({ params }: { params: Promise<{ week: string }> }) {
  const user = await requireUser();
  const { week } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || weekStartOf(week) !== week) notFound();
  const thisWeek = weekStartOf(todayIn(user.timezone));
  if (week > thisWeek) notFound();

  await connectDb();
  const userId = new Types.ObjectId(user.id);
  const existing = await Wrapped.findOne({ userId, weekStart: week }).lean();
  // Past weeks are frozen once built; the current week is a live, unsaved preview
  // (the Sunday 18:00 cron saves it and sends the push).
  const preview = week === thisWeek && !existing;
  const stats = existing ? existing.stats : await buildWrapped(userId, user.timezone, week, !preview);

  return <WrappedStories stats={stats} week={week} userId={user.id} name={user.name.split(" ")[0] ?? user.name} preview={preview} />;
}
