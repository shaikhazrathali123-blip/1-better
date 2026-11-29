import "server-only";
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { Checkin } from "@/models/Checkin";
import { Crew, type ICrew } from "@/models/Crew";
import { CrewMember, type ICrewMember } from "@/models/CrewMember";
import { User, type IUser } from "@/models/User";
import { addDays, todayIn } from "./dates";
import { walkStreak } from "./streaks";
import type { CrewMemberView, CrewSummary } from "./types";

export const CREW_MIN = 3;
export const CREW_MAX = 8;
export const MAX_CREWS_PER_USER = 3;
export const INVITE_CODE_RE = /^[A-Za-z0-9_-]{10}$/;

export function newInviteCode(): string {
  return randomBytes(8).toString("base64url").slice(0, 10);
}

/**
 * Crew streak under never-miss-twice: a day counts only when every member
 * who had joined by that day cast at least one vote. One short day is
 * forgiven (embers); two in a row resets it. The group carries a bad day.
 */
export function crewStreakFrom(
  members: Array<{ userId: string; joinedDate: string }>,
  datesByUser: Map<string, Set<string>>,
  from: string,
  today: string,
) {
  const full = new Set<string>();
  for (let d = from; d <= today; d = addDays(d, 1)) {
    const needed = members.filter((m) => m.joinedDate <= d);
    if (needed.length && needed.every((m) => datesByUser.get(m.userId)?.has(d))) full.add(d);
  }
  const { current, missesInRow } = walkStreak(full, today, from);
  return { current, missesInRow, full };
}

async function datesFor(userIds: Types.ObjectId[], from: string, to: string) {
  const rows = await Checkin.find({ userId: { $in: userIds }, date: { $gte: from, $lte: to } }, { userId: 1, date: 1 }).lean();
  const map = new Map<string, Set<string>>();
  for (const r of rows) {
    const k = r.userId.toString();
    if (!map.has(k)) map.set(k, new Set());
    map.get(k)!.add(r.date);
  }
  return map;
}

/** Everything a crew card or the crew page shows. `viewerTz` decides "today" for the crew streak. */
export async function summarizeCrew(crew: ICrew, viewerId: string, viewerTz: string): Promise<CrewSummary> {
  const memberRows = await CrewMember.find({ crewId: crew._id }).sort({ createdAt: 1 }).lean<ICrewMember[]>();
  const ids = memberRows.map((m) => m.userId);
  const users = await User.find({ _id: { $in: ids } }, { name: 1, picture: 1, timezone: 1 }).lean<IUser[]>();
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));
  const today = todayIn(viewerTz);
  const floor = addDays(today, -400);
  const from = crew.createdDate > floor ? crew.createdDate : floor;
  // One extra day either side covers members in other timezones.
  const dates = await datesFor(ids, addDays(from, -1), addDays(today, 1));

  const members: CrewMemberView[] = memberRows.flatMap((m) => {
    const u = userMap.get(m.userId.toString());
    if (!u) return [];
    const theirToday = todayIn(u.timezone || "UTC");
    return [
      {
        id: u._id.toString(),
        name: u.name,
        picture: u.picture ?? null,
        role: m.role,
        doneToday: !!dates.get(u._id.toString())?.has(theirToday),
        isMe: u._id.toString() === viewerId,
      },
    ];
  });

  const streak = crewStreakFrom(
    memberRows.map((m) => ({ userId: m.userId.toString(), joinedDate: m.joinedDate })),
    dates,
    from,
    today,
  );
  const longest = Math.max(crew.longest ?? 0, streak.current);
  if (longest > (crew.longest ?? 0)) await Crew.updateOne({ _id: crew._id }, { $set: { longest } });

  return {
    id: crew._id.toString(),
    name: crew.name,
    inviteCode: crew.inviteCode,
    isOwner: crew.ownerId.toString() === viewerId,
    members,
    doneToday: members.filter((m) => m.doneToday).length,
    streak: streak.current,
    longest,
    embers: streak.current > 0 && streak.missesInRow === 1,
    open: CREW_MAX - members.length,
  };
}

export async function crewIdsFor(userId: string | Types.ObjectId): Promise<Types.ObjectId[]> {
  return CrewMember.find({ userId }).distinct("crewId");
}

export async function getMyCrews(viewerId: string, viewerTz: string): Promise<CrewSummary[]> {
  const ids = await crewIdsFor(viewerId);
  const crews = await Crew.find({ _id: { $in: ids } }).sort({ createdAt: 1 }).lean<ICrew[]>();
  return Promise.all(crews.map((c) => summarizeCrew(c, viewerId, viewerTz)));
}

/** People who share at least one crew with `userId`. */
export async function crewMateIds(userId: string | Types.ObjectId): Promise<Types.ObjectId[]> {
  const crewIds = await crewIdsFor(userId);
  if (!crewIds.length) return [];
  const uid = typeof userId === "string" ? new Types.ObjectId(userId) : userId;
  return CrewMember.find({ crewId: { $in: crewIds }, userId: { $ne: uid } }).distinct("userId");
}

/** How many days in [from, to] the crew was all-in (for Weekly Wrapped). */
export async function crewFullDays(crew: ICrew, from: string, to: string): Promise<number> {
  const start = crew.createdDate > from ? crew.createdDate : from;
  if (start > to) return 0;
  const memberRows = await CrewMember.find({ crewId: crew._id }, { userId: 1, joinedDate: 1 }).lean<ICrewMember[]>();
  const dates = await datesFor(
    memberRows.map((m) => m.userId),
    start,
    to,
  );
  const { full } = crewStreakFrom(
    memberRows.map((m) => ({ userId: m.userId.toString(), joinedDate: m.joinedDate })),
    dates,
    start,
    to,
  );
  return full.size;
}
