import "server-only";
import { Types } from "mongoose";
import { Checkin } from "@/models/Checkin";
import { Crew, type ICrew } from "@/models/Crew";
import { CrewMember } from "@/models/CrewMember";
import { Follow } from "@/models/Follow";
import { Habit, type IHabit } from "@/models/Habit";
import { Partnership, type IPartnership } from "@/models/Partnership";
import { SocialEvent, type ISocialEvent } from "@/models/SocialEvent";
import { User, type IUser } from "@/models/User";
import { CHALLENGES, challengeByKey } from "./challenges";
import { crewIdsFor, crewMateIds, getMyCrews } from "./crews";
import { diffDays, todayIn } from "./dates";
import { recordSocialEvent } from "./notify";
import { hiddenUserIds, isBlockedBetween, oid } from "./social";
import type { ActivityView, ChallengeView, CommunityData, HabitView, PartnerView } from "./types";

const firstName = (name: string) => name.split(/\s+/)[0] ?? name;

/* ───────────── Connections ───────────── */

/**
 * Can `me` nudge or send support to `them`? Only people you're close to:
 * crew mates, habit partners, or someone you follow (accepted).
 */
export async function canReach(me: string, them: string): Promise<boolean> {
  if (me === them || (await isBlockedBetween(me, them))) return false;
  const [follows, partner, mates] = await Promise.all([
    Follow.exists({ followerId: oid(me), followingId: oid(them), status: "accepted" }),
    Partnership.exists({
      status: "active",
      $or: [
        { requesterId: oid(me), partnerId: oid(them) },
        { requesterId: oid(them), partnerId: oid(me) },
      ],
    }),
    crewMateIds(me),
  ]);
  return !!follows || !!partner || mates.some((m) => m.equals(them));
}

export async function votedToday(userId: string | Types.ObjectId): Promise<boolean> {
  const u = await User.findById(userId, { timezone: 1 }).lean<IUser>();
  if (!u) return false;
  return !!(await Checkin.exists({ userId: u._id, date: todayIn(u.timezone) }));
}

/* ───────────── Check-in side effects ───────────── */

/**
 * After a vote: tell the last crew member still to vote, and let an
 * active partner know you did your shared habit (both one per day).
 */
export async function afterCheckIn(user: { id: string; name: string }, habitId: Types.ObjectId, firstToday: boolean) {
  const me = oid(user.id);
  const name = firstName(user.name);

  if (firstToday) {
    const crewIds = await crewIdsFor(me);
    if (crewIds.length) {
      const crews = await Crew.find({ _id: { $in: crewIds } }).lean<ICrew[]>();
      for (const crew of crews) {
        const memberIds = await CrewMember.find({ crewId: crew._id }).distinct("userId");
        const users = await User.find({ _id: { $in: memberIds } }, { timezone: 1 }).lean<IUser[]>();
        const pending: IUser[] = [];
        for (const u of users) {
          if (!(await Checkin.exists({ userId: u._id, date: todayIn(u.timezone) }))) pending.push(u);
        }
        if (pending.length === 1 && !pending[0]!._id.equals(me)) {
          const last = pending[0]!;
          const total = users.length;
          await recordSocialEvent({
            toId: last._id,
            kind: "crew_last",
            text: `${crew.name} is at ${total - 1}/${total}. You're the last one today.`,
            url: `/crew/${crew._id}`,
            key: `crew_last:${crew._id}:${todayIn(last.timezone)}`,
            push: { title: `${crew.name}: ${total - 1}/${total} 🔥`, body: "You're the last one. Even 2 minutes counts." },
          });
        }
      }
    }
  }

  const pairs = await Partnership.find({
    status: "active",
    $or: [
      { requesterId: me, requesterHabitId: habitId },
      { partnerId: me, partnerHabitId: habitId },
    ],
  }).lean<IPartnership[]>();
  for (const p of pairs) {
    const otherId = p.requesterId.equals(me) ? p.partnerId : p.requesterId;
    const otherHabit = p.requesterId.equals(me) ? p.partnerHabitId : p.requesterHabitId;
    const other = await User.findById(otherId, { timezone: 1 }).lean<IUser>();
    if (!other) continue;
    const theirToday = todayIn(other.timezone);
    if (await Checkin.exists({ habitId: otherHabit, date: theirToday })) continue;
    await recordSocialEvent({
      toId: otherId,
      fromId: me,
      kind: "partner_done",
      text: `${name} did ${p.title}. Your turn?`,
      url: "/today",
      key: `partner_done:${p._id}:${user.id}:${theirToday}`,
      push: { title: `${name} did ${p.title} ✓`, body: "Your turn. You're doing this together." },
    });
  }
}

/** Called by the streaks cron when someone drops to embers: tell the people closest to them. */
export async function notifyEmbers(user: { _id: Types.ObjectId; name: string }, date: string) {
  const [mates, pairs] = await Promise.all([
    crewMateIds(user._id),
    Partnership.find({ status: "active", $or: [{ requesterId: user._id }, { partnerId: user._id }] }).lean<IPartnership[]>(),
  ]);
  const ids = new Map<string, Types.ObjectId>();
  for (const m of mates) ids.set(m.toString(), m);
  for (const p of pairs) {
    const other = p.requesterId.equals(user._id) ? p.partnerId : p.requesterId;
    ids.set(other.toString(), other);
  }
  const name = firstName(user.name);
  for (const to of ids.values()) {
    await recordSocialEvent({
      toId: to,
      fromId: user._id,
      kind: "embers",
      text: `${name} is on embers. Send a 🫂?`,
      url: `/u/${user._id}`,
      key: `embers:${user._id}:${to}:${date}`,
      push: { title: `${name} is on embers`, body: "One miss is human. Send a 🫂 to help them come back." },
    });
  }
}

/* ───────────── Today: partner + challenge info per habit ───────────── */

export async function decorateHabits(userId: string, tz: string, habits: HabitView[]): Promise<HabitView[]> {
  if (!habits.length) return habits;
  const me = oid(userId);
  const today = todayIn(tz);
  const habitIds = habits.map((h) => oid(h.id));
  const [pairs, raw] = await Promise.all([
    Partnership.find({
      status: "active",
      $or: [{ requesterHabitId: { $in: habitIds } }, { partnerHabitId: { $in: habitIds } }],
    }).lean<IPartnership[]>(),
    Habit.find({ _id: { $in: habitIds }, challengeKey: { $ne: null } }, { challengeKey: 1, challengeJoined: 1 }).lean<IHabit[]>(),
  ]);

  const partnerByHabit = new Map<string, HabitView["partner"]>();
  for (const p of pairs) {
    const mine = p.requesterId.equals(me);
    const myHabit = (mine ? p.requesterHabitId : p.partnerHabitId).toString();
    const otherId = mine ? p.partnerId : p.requesterId;
    const otherHabit = mine ? p.partnerHabitId : p.requesterHabitId;
    const other = await User.findById(otherId, { name: 1, picture: 1, timezone: 1 }).lean<IUser>();
    if (!other) continue;
    const doneToday = !!(await Checkin.exists({ habitId: otherHabit, date: todayIn(other.timezone) }));
    partnerByHabit.set(myHabit, { id: other._id.toString(), name: firstName(other.name), picture: other.picture ?? null, doneToday });
  }

  const challengeByHabit = new Map<string, HabitView["challenge"]>();
  for (const h of raw) {
    const def = challengeByKey(h.challengeKey);
    if (!def || !h.challengeJoined) continue;
    const done = await Checkin.countDocuments({ habitId: h._id, date: { $gte: h.challengeJoined } });
    challengeByHabit.set(h._id.toString(), {
      key: def.key,
      title: def.title,
      day: Math.min(def.days, diffDays(today, h.challengeJoined) + 1),
      days: def.days,
      done,
    });
  }

  return habits.map((h) => ({ ...h, partner: partnerByHabit.get(h.id) ?? null, challenge: challengeByHabit.get(h.id) ?? null }));
}

/* ───────────── Circle → Together tab ───────────── */

export async function getPartners(userId: string): Promise<PartnerView[]> {
  const me = oid(userId);
  const rows = await Partnership.find({ $or: [{ requesterId: me }, { partnerId: me }] })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean<IPartnership[]>();
  const hidden = await hiddenUserIds(userId);
  const out: PartnerView[] = [];
  const meUser = await User.findById(me, { timezone: 1 }).lean<IUser>();
  const myToday = todayIn(meUser?.timezone ?? "UTC");
  for (const p of rows) {
    const outgoing = p.requesterId.equals(me);
    const otherId = outgoing ? p.partnerId : p.requesterId;
    if (hidden.some((h) => h.equals(otherId))) continue;
    const other = await User.findById(otherId, { name: 1, picture: 1, timezone: 1 }).lean<IUser>();
    if (!other) continue;
    const otherHabit = outgoing ? p.partnerHabitId : p.requesterHabitId;
    const myHabit = outgoing ? p.requesterHabitId : p.partnerHabitId;
    const [theyDone, iDone] = await Promise.all([
      Checkin.exists({ habitId: otherHabit, date: todayIn(other.timezone) }),
      Checkin.exists({ habitId: myHabit, date: myToday }),
    ]);
    out.push({
      id: p._id.toString(),
      title: p.title,
      status: p.status,
      direction: outgoing ? "outgoing" : "incoming",
      other: { id: other._id.toString(), name: other.name, picture: other.picture ?? null, doneToday: !!theyDone },
      meDoneToday: !!iDone,
    });
  }
  return out;
}

export async function getChallenges(userId: string, tz: string): Promise<ChallengeView[]> {
  const today = todayIn(tz);
  const mine = await Habit.find({ userId: oid(userId), active: true, challengeKey: { $ne: null } }).lean<IHabit[]>();
  return Promise.all(
    CHALLENGES.map(async (c) => {
      const ids = await Habit.find({ challengeKey: c.key, active: true }).distinct("_id");
      const showedUpToday = ids.length ? await Checkin.countDocuments({ habitId: { $in: ids }, date: today }) : 0;
      const h = mine.find((x) => x.challengeKey === c.key);
      let my: ChallengeView["mine"] = null;
      if (h?.challengeJoined) {
        const done = await Checkin.countDocuments({ habitId: h._id, date: { $gte: h.challengeJoined } });
        my = { habitId: h._id.toString(), day: Math.min(c.days, diffDays(today, h.challengeJoined) + 1), done, complete: done >= c.days };
      }
      return {
        key: c.key,
        title: c.title,
        blurb: c.blurb,
        track: c.track,
        icon: c.icon,
        days: c.days,
        participants: ids.length,
        showedUpToday,
        mine: my,
      };
    }),
  );
}

export async function getActivity(userId: string, limit = 20): Promise<ActivityView[]> {
  const rows = await SocialEvent.find({ toId: oid(userId) }).sort({ createdAt: -1 }).limit(limit).lean<ISocialEvent[]>();
  const fromIds = [...new Set(rows.flatMap((r) => (r.fromId ? [r.fromId.toString()] : [])))].map(oid);
  const users = await User.find({ _id: { $in: fromIds } }, { name: 1, picture: 1 }).lean<IUser[]>();
  const map = new Map(users.map((u) => [u._id.toString(), u]));
  return rows.map((r) => {
    const f = r.fromId ? map.get(r.fromId.toString()) : undefined;
    return {
      id: r._id.toString(),
      kind: r.kind,
      text: r.text,
      url: r.url,
      createdAt: r.createdAt.toISOString(),
      unread: !r.readAt,
      from: f ? { id: f._id.toString(), name: f.name, picture: f.picture ?? null } : null,
    };
  });
}

export async function getCommunityData(userId: string, tz: string): Promise<CommunityData> {
  const [crews, partners, challenges, activity] = await Promise.all([
    getMyCrews(userId, tz),
    getPartners(userId),
    getChallenges(userId, tz),
    getActivity(userId),
  ]);
  return { crews, partners, challenges, activity };
}
