import "server-only";
import type { Types } from "mongoose";
import { CrewMember } from "@/models/CrewMember";
import { Follow } from "@/models/Follow";
import { Partnership } from "@/models/Partnership";
import { User, type IUser } from "@/models/User";
import { hiddenUserIds, oid } from "./social";
import type { FriendsData, PersonView } from "./types";

/** Nearby radius, and how long a shared location stays visible without being refreshed. */
export const NEARBY_RADIUS_M = 50_000;
export const NEARBY_TTL_DAYS = 14;
/** Snap to a ~2 km grid so nobody's exact position is ever stored. */
const GRID = 0.02;
export const snap = (v: number) => Math.round(v / GRID) * GRID;

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Rounded, never exact: "Under 5 km", "About 10 km", ... */
function distanceLabel(m: number): string {
  const km = m / 1000;
  if (km < 5) return "Under 5 km away";
  if (km < 15) return "About 10 km away";
  if (km < 30) return "About 25 km away";
  return "About 50 km away";
}

const PUBLIC_FIELDS = { name: 1, picture: 1, bio: 1, identity: 1 } as const;

interface Ctx {
  me: Types.ObjectId;
  /** Never show: me, blocked either way, muted. */
  exclude: Types.ObjectId[];
  following: Map<string, "accepted" | "pending">;
  followers: Set<string>;
}

async function context(userId: string): Promise<Ctx> {
  const me = oid(userId);
  const [hidden, outgoing, incoming] = await Promise.all([
    hiddenUserIds(userId),
    Follow.find({ followerId: me }, { followingId: 1, status: 1 }).lean(),
    Follow.find({ followingId: me, status: "accepted" }, { followerId: 1 }).lean(),
  ]);
  return {
    me,
    exclude: [me, ...hidden],
    following: new Map(outgoing.map((f) => [f.followingId.toString(), f.status])),
    followers: new Set(incoming.map((f) => f.followerId.toString())),
  };
}

function toPerson(ctx: Ctx, u: Pick<IUser, "_id" | "name" | "picture" | "bio" | "identity">, reason: string): PersonView {
  const id = u._id.toString();
  const f = ctx.following.get(id);
  return {
    id,
    name: u.name,
    picture: u.picture ?? null,
    reason,
    relation: f === "accepted" ? "following" : f === "pending" ? "pending" : "none",
    followsMe: ctx.followers.has(id),
  };
}

/** Everything the Find Friends sheet shows when the search box is empty. */
export async function getFriendsData(userId: string): Promise<FriendsData> {
  const ctx = await context(userId);
  const meDoc = await User.findById(ctx.me, { nearbyPoint: 1, nearbyAt: 1 }).lean<IUser>();
  const nearbyOn = !!meDoc?.nearbyPoint;

  const [followBack, suggested, nearby, friends] = await Promise.all([
    getFollowBack(ctx),
    getSuggested(ctx),
    nearbyOn ? getNearby(ctx, meDoc!.nearbyPoint!.coordinates) : Promise.resolve([]),
    getFriends(ctx),
  ]);
  return { nearbyOn, followBack, suggested, nearby, friends };
}

/** People who follow me that I don't follow yet. */
async function getFollowBack(ctx: Ctx): Promise<PersonView[]> {
  const ids = [...ctx.followers].filter((id) => !ctx.following.has(id)).map(oid);
  if (!ids.length) return [];
  const users = await User.find({ _id: { $in: ids, $nin: ctx.exclude } }, PUBLIC_FIELDS).limit(20).lean<IUser[]>();
  return users.map((u) => toPerson(ctx, u, "Follows you"));
}

/** Mutual follows: the people we call "friends". */
async function getFriends(ctx: Ctx): Promise<PersonView[]> {
  const ids = [...ctx.followers].filter((id) => ctx.following.get(id) === "accepted").map(oid);
  if (!ids.length) return [];
  const users = await User.find({ _id: { $in: ids, $nin: ctx.exclude } }, PUBLIC_FIELDS).limit(50).lean<IUser[]>();
  return users.map((u) => toPerson(ctx, u, "Friend"));
}

/**
 * Crew mates and partners I don't follow, then friends of friends ranked by
 * how many people I follow also follow them.
 */
async function getSuggested(ctx: Ctx): Promise<PersonView[]> {
  const skip = new Set([...ctx.exclude.map(String), ...ctx.following.keys(), ...ctx.followers]);
  const reasons = new Map<string, { reason: string; score: number }>();

  // Crew mates and partners: the strongest signal.
  const myCrews = await CrewMember.find({ userId: ctx.me }, { crewId: 1 }).lean();
  const [mates, partners] = await Promise.all([
    myCrews.length ? CrewMember.find({ crewId: { $in: myCrews.map((c) => c.crewId) } }, { userId: 1 }).lean() : [],
    Partnership.find({ $or: [{ requesterId: ctx.me }, { partnerId: ctx.me }], status: "active" }, { requesterId: 1, partnerId: 1 }).lean(),
  ]);
  for (const m of mates) {
    const id = m.userId.toString();
    if (!skip.has(id)) reasons.set(id, { reason: "In your crew", score: 100 });
  }
  for (const p of partners) {
    const id = (p.requesterId.equals(ctx.me) ? p.partnerId : p.requesterId).toString();
    if (!skip.has(id) && !reasons.has(id)) reasons.set(id, { reason: "Your habit partner", score: 90 });
  }

  // Friends of friends.
  const followed = [...ctx.following].filter(([, s]) => s === "accepted").map(([id]) => oid(id));
  if (followed.length) {
    const fof = await Follow.aggregate<{ _id: Types.ObjectId; n: number }>([
      { $match: { followerId: { $in: followed }, status: "accepted" } },
      { $group: { _id: "$followingId", n: { $sum: 1 } } },
      { $sort: { n: -1 } },
      { $limit: 60 },
    ]);
    for (const r of fof) {
      const id = r._id.toString();
      if (skip.has(id) || reasons.has(id)) continue;
      reasons.set(id, { reason: r.n === 1 ? "1 mutual friend" : `${r.n} mutual friends`, score: r.n });
    }
  }

  const ranked = [...reasons].sort((a, b) => b[1].score - a[1].score).slice(0, 20);
  if (!ranked.length) return [];
  const users = await User.find({ _id: { $in: ranked.map(([id]) => oid(id)) }, onboarded: true }, PUBLIC_FIELDS).lean<IUser[]>();
  const byId = new Map(users.map((u) => [u._id.toString(), u]));
  return ranked.flatMap(([id, r]) => {
    const u = byId.get(id);
    return u ? [toPerson(ctx, u, r.reason)] : [];
  });
}

let geoIndexReady: Promise<unknown> | null = null;

/** Others who opted in to Nearby within the radius, recently refreshed. */
async function getNearby(ctx: Ctx, coordinates: [number, number]): Promise<PersonView[]> {
  geoIndexReady ??= User.collection.createIndex({ nearbyPoint: "2dsphere" }).catch(() => null);
  await geoIndexReady;
  const since = new Date(Date.now() - NEARBY_TTL_DAYS * 86_400_000);
  try {
    const rows = await User.aggregate<IUser & { dist: number }>([
      {
        $geoNear: {
          near: { type: "Point", coordinates },
          distanceField: "dist",
          maxDistance: NEARBY_RADIUS_M,
          spherical: true,
          key: "nearbyPoint",
          query: { _id: { $nin: ctx.exclude }, nearbyAt: { $gte: since }, onboarded: true },
        },
      },
      { $limit: 30 },
      { $project: { ...PUBLIC_FIELDS, dist: 1 } },
    ]);
    return rows.map((u) => toPerson(ctx, u, distanceLabel(u.dist)));
  } catch (err) {
    console.error("[friends] nearby query failed", err);
    return [];
  }
}

/** Name search. */
export async function searchPeople(userId: string, q: string): Promise<PersonView[]> {
  const ctx = await context(userId);
  const users = await User.find(
    { _id: { $nin: ctx.exclude }, onboarded: true, name: { $regex: escapeRegex(q.trim()), $options: "i" } },
    PUBLIC_FIELDS,
  )
    .limit(25)
    .lean<IUser[]>();
  return users.map((u) => toPerson(ctx, u, ctx.followers.has(u._id.toString()) ? "Follows you" : u.identity || u.bio || ""));
}
