import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { PushSubscriptionModel } from "@/models/PushSubscription";

export const dynamic = "force-dynamic";

const Sub = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const parsed = Sub.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await connectDb();
  // An endpoint belongs to one browser; re-point it at whoever is signed in now.
  await PushSubscriptionModel.updateOne(
    { endpoint: parsed.data.endpoint },
    { $set: { userId: new Types.ObjectId(user.id), keys: parsed.data.keys }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true },
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const parsed = z.object({ endpoint: z.string().url().max(1000) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await connectDb();
  await PushSubscriptionModel.deleteOne({ endpoint: parsed.data.endpoint, userId: new Types.ObjectId(user.id) });
  return NextResponse.json({ ok: true });
}
