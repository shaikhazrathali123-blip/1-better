/**
 * npm run seed
 * 12 preset habits (lib/presets.ts), 15 demo users with real check-in
 * history, streaks and badges, 40 feed posts, follows and reactions.
 * Safe to re-run: removes previous demo data first (users with isDemo: true).
 */
import mongoose, { Types } from "mongoose";
import { PRESETS } from "../lib/presets";
import { IDENTITIES, levelFor, levelName } from "../lib/identity";
import { addDays, todayIn } from "../lib/dates";
import { multiplier } from "../lib/curve";
import { recomputeStreak } from "../lib/streaks";
import { User } from "../models/User";
import { Habit } from "../models/Habit";
import { Checkin } from "../models/Checkin";
import { Streak } from "../models/Streak";
import { Badge } from "../models/Badge";
import { Post } from "../models/Post";
import { Reaction } from "../models/Reaction";
import { Follow } from "../models/Follow";
import { REACTION_KINDS } from "../lib/reactions";
import { REPLY_KINDS } from "../lib/replies";
import { CHALLENGES } from "../lib/challenges";
import { Crew } from "../models/Crew";
import { CrewMember } from "../models/CrewMember";
import { Partnership } from "../models/Partnership";
import { Reply } from "../models/Reply";
import { SocialEvent } from "../models/SocialEvent";
import { randomBytes } from "node:crypto";
import { withDnsFallback } from "../lib/dns-fallback";

for (const f of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(f);
  } catch {
    /* optional */
  }
}

// Deterministic PRNG so the demo looks the same every run.
let seed = 1337;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
const shuffle = <T>(a: T[]) => a.map((v) => [rnd(), v] as const).sort((x, y) => x[0] - y[0]).map(([, v]) => v);

const PEOPLE: Array<{ name: string; tz: string; bio: string; days: number; consistency: number; missYesterday?: boolean }> = [
  { name: "Maya Chen", tz: "America/Los_Angeles", bio: "Morning person in training ☀️", days: 128, consistency: 0.97 },
  { name: "Jordan Ellis", tz: "America/New_York", bio: "Lifting, walking, sleeping on time.", days: 64, consistency: 0.93 },
  { name: "Aisha Rahman", tz: "Europe/London", bio: "SPF evangelist.", days: 41, consistency: 0.95 },
  { name: "Leo Martins", tz: "America/Sao_Paulo", bio: "8k steps or bust.", days: 22, consistency: 0.9 },
  { name: "Priya Nair", tz: "Asia/Kolkata", bio: "Glow inside and out.", days: 104, consistency: 0.96 },
  { name: "Sam Okafor", tz: "Africa/Lagos", bio: "Two minutes is still a win.", days: 15, consistency: 0.8, missYesterday: true },
  { name: "Hana Sato", tz: "Asia/Tokyo", bio: "Posture check queen.", days: 36, consistency: 0.92 },
  { name: "Noah Fischer", tz: "Europe/Berlin", bio: "Phone out of the bedroom.", days: 9, consistency: 0.85 },
  { name: "Isabella Rossi", tz: "Europe/Rome", bio: "Planning tomorrow's outfit tonight.", days: 52, consistency: 0.9 },
  { name: "Ethan Brooks", tz: "America/Chicago", bio: "Protein first.", days: 7, consistency: 1 },
  { name: "Zara Ahmed", tz: "Asia/Dubai", bio: "Water bottle always full.", days: 31, consistency: 0.94 },
  { name: "Lucas Dubois", tz: "Europe/Paris", bio: "Sunlight before screens.", days: 18, consistency: 0.78, missYesterday: true },
  { name: "Chloe Kim", tz: "Asia/Seoul", bio: "Skincare + sleep = glow.", days: 73, consistency: 0.92 },
  { name: "Mateo García", tz: "Europe/Madrid", bio: "Showing up every day.", days: 26, consistency: 0.88 },
  { name: "Olivia Taylor", tz: "Australia/Sydney", bio: "Small steps, long road.", days: 12, consistency: 0.9 },
];

const CAPTIONS = [
  "Didn't want to. Did it anyway.",
  "Two minutes turned into twenty.",
  "Stacked it after coffee. Works every time.",
  "Rain walk counts double.",
  "Lights off by 11. New me.",
  "Skin is thanking me.",
  "",
  "",
  "Small win, still a win.",
  "Back at it.",
  "",
  "Felt good today.",
];

/** Longest run under never-miss-twice, scanning forward. */
function longestRun(days: Set<string>, from: string, to: string) {
  let best = 0;
  let cur = 0;
  let misses = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (days.has(d)) {
      cur++;
      misses = 0;
    } else if (++misses >= 2) cur = 0;
    best = Math.max(best, cur);
  }
  return best;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set (add it to .env.local).");
  await withDnsFallback(() => mongoose.connect(uri, { dbName: process.env.MONGODB_DB || undefined }));
  await Promise.all([User, Habit, Checkin, Streak, Badge, Post, Reaction, Follow, Crew, CrewMember, Partnership, Reply, SocialEvent].map((m) => (m as unknown as { syncIndexes: () => Promise<unknown> }).syncIndexes()));

  // Clean previous demo data.
  const old = await User.find({ isDemo: true }).distinct("_id");
  if (old.length) {
    const oldPosts = await Post.find({ userId: { $in: old } }).distinct("_id");
    await Promise.all([
      Habit.deleteMany({ userId: { $in: old } }),
      Checkin.deleteMany({ userId: { $in: old } }),
      Streak.deleteMany({ userId: { $in: old } }),
      Badge.deleteMany({ userId: { $in: old } }),
      Reaction.deleteMany({ $or: [{ userId: { $in: old } }, { postId: { $in: oldPosts } }] }),
      Post.deleteMany({ userId: { $in: old } }),
      Follow.deleteMany({ $or: [{ followerId: { $in: old } }, { followingId: { $in: old } }] }),
      Reply.deleteMany({ $or: [{ userId: { $in: old } }, { postId: { $in: oldPosts } }] }),
      SocialEvent.deleteMany({ $or: [{ toId: { $in: old } }, { fromId: { $in: old } }] }),
      Partnership.deleteMany({ $or: [{ requesterId: { $in: old } }, { partnerId: { $in: old } }] }),
      User.deleteMany({ _id: { $in: old } }),
    ]);
    const oldCrews = await Crew.find({ ownerId: { $in: old } }).distinct("_id");
    await Promise.all([Crew.deleteMany({ _id: { $in: oldCrews } }), CrewMember.deleteMany({ $or: [{ crewId: { $in: oldCrews } }, { userId: { $in: old } }] })]);
    console.log(`Removed ${old.length} previous demo users.`);
  }

  console.log(`Presets: ${PRESETS.length} habits (${PRESETS.filter((p) => p.track === "glow").length} Glow, ${PRESETS.filter((p) => p.track === "vital").length} Vital).`);

  const users: Array<{ _id: Types.ObjectId; tz: string; habits: Array<{ _id: Types.ObjectId; preset: (typeof PRESETS)[number] }>; streak: number }> = [];


  for (const [i, p] of PEOPLE.entries()) {
    const identity = IDENTITIES[i % IDENTITIES.length]!.statement;
    const u = await User.create({
      googleId: `demo-${i + 1}`,
      email: `demo${i + 1}@demo.1percent.club`,
      name: p.name,
      picture: null,
      bio: p.bio,
      timezone: p.tz,
      identity,
      isPrivate: i === 7, // one private account to exercise approvals
      onboarded: true,
      isDemo: true,
      createdAt: new Date(Date.now() - (p.days + 2) * 86_400_000),
    });

    const chosen = shuffle([...PRESETS]).slice(0, 3 + Math.floor(rnd() * 3));
    const habits = await Habit.insertMany(
      chosen.map((h, order) => ({
        userId: u._id,
        title: h.title,
        track: h.track,
        icon: h.icon,
        stackAnchor: h.stackAnchor,
        twoMinVersion: h.twoMinVersion,
        order,
        createdAt: u.createdAt,
      })),
    );

    // Check-in history in the user's timezone.
    const today = todayIn(p.tz);
    const start = addDays(today, -p.days);
    const rows: Array<Record<string, unknown>> = [];
    const activeDays = new Set<string>();
    for (let d = start; d <= today; d = addDays(d, 1)) {
      const isToday = d === today;
      if (p.missYesterday && d === addDays(today, -1)) continue;
      if (!isToday && rnd() > p.consistency) continue;
      if (isToday && rnd() < 0.35) continue;
      activeDays.add(d);
      habits.forEach((h) => {
        if (rnd() < (isToday ? 0.5 : 0.8)) {
          rows.push({ userId: u._id, habitId: h._id, date: d, isTwoMin: rnd() < 0.15, createdAt: new Date(`${d}T${String(7 + Math.floor(rnd() * 13)).padStart(2, "0")}:00:00Z`) });
        }
      });
      if (!rows.some((r) => r.date === d)) {
        rows.push({ userId: u._id, habitId: habits[0]!._id, date: d, isTwoMin: true, createdAt: new Date(`${d}T12:00:00Z`) });
      }
    }
    await Checkin.insertMany(rows);

    const snap = await recomputeStreak(u._id, p.tz);
    const longest = Math.max(snap.current, longestRun(activeDays, start, today));
    await Streak.updateOne({ userId: u._id }, { $set: { longest } });
    const level = levelFor(snap.totalDays);
    await User.updateOne({ _id: u._id }, { $set: { identityLevel: level } });

    const kinds = ["first_checkin"];
    if (rows.some((r) => r.isTwoMin)) kinds.push("first_two_min");
    if (longest >= 7) kinds.push("streak_7");
    if (longest >= 30) kinds.push("streak_30");
    if (longest >= 100) kinds.push("streak_100");
    if (p.missYesterday || p.consistency < 0.9) kinds.push("first_comeback");
    if (multiplier(snap.totalDays) >= 1.5) kinds.push("curve_1_5");
    if (i % 3 === 0) kinds.push("perfect_day");
    await Badge.insertMany(kinds.map((kind) => ({ userId: u._id, kind, earnedAt: u.createdAt })));

    users.push({ _id: u._id, tz: p.tz, habits: habits.map((h, k) => ({ _id: h._id, preset: chosen[k]! })), streak: snap.current });
    console.log(`  ${p.name.padEnd(16)} ${String(snap.current).padStart(3)}-day streak · ${snap.totalDays} days · ${levelName(level)}${snap.state === "embers" ? " · embers" : ""}`);
  }

  // 40 feed posts over the last ~3 days.
  const posts: Array<Record<string, unknown>> = [];
  for (let k = 0; k < 40; k++) {
    const u = users[k % users.length]!;
    const createdAt = new Date(Date.now() - Math.floor(rnd() * 72 * 3600_000));
    const roll = rnd();
    if (roll < 0.72) {
      const h = pick(u.habits);
      const isTwoMin = rnd() < 0.2;
      posts.push({
        userId: u._id,
        type: "checkin",
        visibility: "public",
        caption: pick(CAPTIONS),
        createdAt,
        payload: { habitId: h._id.toString(), habitTitle: h.preset.title, track: h.preset.track, icon: h.preset.icon, stackAnchor: h.preset.stackAnchor, twoMinVersion: h.preset.twoMinVersion, isTwoMin, streak: u.streak },
      });
    } else if (roll < 0.82) {
      posts.push({ userId: u._id, type: "milestone", visibility: "public", createdAt, payload: { days: pick([7, 30, 100]) } });
    } else if (roll < 0.9) {
      posts.push({ userId: u._id, type: "comeback", visibility: "public", createdAt, payload: { streak: u.streak } });
    } else if (roll < 0.95) {
      posts.push({ userId: u._id, type: "levelup", visibility: "public", createdAt, payload: { level: 2, levelName: pick(["Sprout", "Builder", "Compounder"]) } });
    } else {
      const days = pick([10, 20, 30, 40, 50]);
      posts.push({ userId: u._id, type: "curve", visibility: "public", createdAt, payload: { days, multiplier: multiplier(days) } });
    }
  }
  const inserted = (await Post.insertMany(posts)) as unknown as Array<{ _id: Types.ObjectId; userId: Types.ObjectId; createdAt: Date }>;

  // Follows + reactions between demo users.
  const follows: Array<Record<string, unknown>> = [];
  for (const a of users) for (const b of users) if (a !== b && rnd() < 0.35) follows.push({ followerId: a._id, followingId: b._id, status: "accepted" });
  await Follow.insertMany(follows);
  const reactions: Array<Record<string, unknown>> = [];
  for (const p of inserted) {
    for (const u of shuffle([...users]).slice(0, Math.floor(rnd() * 7))) {
      if (u._id.equals(p.userId)) continue;
      reactions.push({ postId: p._id, userId: u._id, kind: pick(REACTION_KINDS), createdAt: new Date(p.createdAt.getTime() + 600_000) });
    }
  }
  await Reaction.insertMany(reactions, { ordered: false }).catch(() => {});

  // ───── Community: challenges, crews, partners, replies ─────
  const byName = (n: string) => users[PEOPLE.findIndex((p) => p.name === n)]!;

  // Half the demo users are in a challenge, joined 3–12 days ago.
  let challengeHabits = 0;
  for (const [i, u] of users.entries()) {
    if (i % 2) continue;
    const c = CHALLENGES[i % CHALLENGES.length]!;
    const today = todayIn(u.tz);
    const joined = addDays(today, -(3 + Math.floor(rnd() * 10)));
    const h = await Habit.create({
      userId: u._id,
      title: c.habit.title,
      track: c.track,
      icon: c.icon,
      stackAnchor: c.habit.stackAnchor,
      twoMinVersion: c.habit.twoMinVersion,
      order: u.habits.length,
      challengeKey: c.key,
      challengeJoined: joined,
    });
    const rows: Array<Record<string, unknown>> = [];
    for (let d = joined; d <= today; d = addDays(d, 1)) {
      if (rnd() < (d === today ? 0.6 : 0.9)) rows.push({ userId: u._id, habitId: h._id, date: d, isTwoMin: rnd() < 0.15, createdAt: new Date(`${d}T09:00:00Z`) });
    }
    await Checkin.insertMany(rows, { ordered: false }).catch(() => {});
    await recomputeStreak(u._id, u.tz);
    challengeHabits++;
  }

  const CREWS: Array<{ name: string; members: string[] }> = [
    { name: "Morning people", members: ["Maya Chen", "Jordan Ellis", "Aisha Rahman", "Priya Nair", "Hana Sato"] },
    { name: "Glow club", members: ["Chloe Kim", "Zara Ahmed", "Isabella Rossi", "Sam Okafor"] },
    { name: "Step squad", members: ["Leo Martins", "Mateo García", "Ethan Brooks", "Lucas Dubois"] },
  ];
  const codes: string[] = [];
  for (const c of CREWS) {
    const owner = byName(c.members[0]!);
    const createdDate = addDays(todayIn(owner.tz), -21);
    const inviteCode = randomBytes(8).toString("base64url").slice(0, 10);
    const crew = await Crew.create({ name: c.name, ownerId: owner._id, inviteCode, createdDate });
    await CrewMember.insertMany(
      c.members.map((n, k) => ({ crewId: crew._id, userId: byName(n)._id, role: k === 0 ? "owner" : "member", joinedDate: createdDate })),
    );
    codes.push(`${c.name}: /join/${inviteCode}`);
  }

  // Habit partners: pairs who already share a preset habit.
  let partners = 0;
  for (let a = 0; a < users.length && partners < 4; a++) {
    for (let b = a + 1; b < users.length && partners < 4; b++) {
      const ha = users[a]!.habits.find((x) => users[b]!.habits.some((y) => y.preset.key === x.preset.key));
      if (!ha || rnd() < 0.5) continue;
      const hb = users[b]!.habits.find((y) => y.preset.key === ha.preset.key)!;
      await Partnership.create({ requesterId: users[a]!._id, requesterHabitId: ha._id, partnerId: users[b]!._id, partnerHabitId: hb._id, title: ha.preset.title, status: "active" });
      partners++;
    }
  }

  // A few preset replies on posts.
  const replies: Array<Record<string, unknown>> = [];
  for (const p of inserted) {
    for (const u of shuffle([...users]).slice(0, Math.floor(rnd() * 3))) {
      if (u._id.equals(p.userId)) continue;
      replies.push({ postId: p._id, userId: u._id, kind: pick(REPLY_KINDS), createdAt: new Date(p.createdAt.getTime() + 900_000) });
    }
  }
  await Reply.insertMany(replies, { ordered: false }).catch(() => {});

  console.log(`\nCommunity: ${CREWS.length} crews, ${partners} partnerships, ${challengeHabits} challenge habits, ${replies.length} replies.`);
  console.log("Demo crew invites (open one with your own account to try joining):");
  for (const c of codes) console.log(`  ${c}`);

  console.log(`\nSeeded ${users.length} users, ${inserted.length} posts, ${follows.length} follows, ${reactions.length} reactions.`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
