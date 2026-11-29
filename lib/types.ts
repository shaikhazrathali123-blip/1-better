import type { Track } from "./presets";
import type { ReactionKind } from "./reactions";
import type { ReplyKind } from "./replies";

/** Client-facing shapes (plain JSON). */

export interface HabitView {
  id: string;
  title: string;
  track: Track;
  icon: string;
  stackAnchor: string;
  twoMinVersion: string;
  reminderTime: string | null;
  order: number;
  streak: number;
  /** Habit partner on this habit, if paired. */
  partner?: { id: string; name: string; picture: string | null; doneToday: boolean } | null;
  /** Set when the habit came from a community challenge. */
  challenge?: { key: string; title: string; day: number; days: number; done: number } | null;
}

/* ───────────── Community ───────────── */

export interface CrewMemberView {
  id: string;
  name: string;
  picture: string | null;
  role: "owner" | "member";
  doneToday: boolean;
  isMe: boolean;
}

export interface CrewSummary {
  id: string;
  name: string;
  inviteCode: string;
  isOwner: boolean;
  members: CrewMemberView[];
  doneToday: number;
  streak: number;
  longest: number;
  embers: boolean;
  /** Spots left before the crew is full. */
  open: number;
}

export interface PartnerView {
  id: string;
  title: string;
  status: "pending" | "active";
  /** "incoming" = they asked me; "outgoing" = I asked them. */
  direction: "incoming" | "outgoing";
  other: { id: string; name: string; picture: string | null; doneToday: boolean };
  meDoneToday: boolean;
}

export interface ChallengeView {
  key: string;
  title: string;
  blurb: string;
  track: Track;
  icon: string;
  days: number;
  participants: number;
  showedUpToday: number;
  mine: { habitId: string; day: number; done: number; complete: boolean } | null;
}

export interface ActivityView {
  id: string;
  kind: string;
  text: string;
  url: string;
  createdAt: string;
  unread: boolean;
  from: { id: string; name: string; picture: string | null } | null;
}

export interface CommunityData {
  crews: CrewSummary[];
  partners: PartnerView[];
  challenges: ChallengeView[];
  activity: ActivityView[];
}

export interface CheckinView {
  id: string;
  habitId: string;
  isTwoMin: boolean;
  photoUrl: string | null;
  createdAt: string;
}

export interface AuthorView {
  id: string;
  name: string;
  picture: string | null;
  archetype: string;
  streak: number;
}

export type PostVisibility = "private" | "followers" | "public";

export interface FeedPost {
  id: string;
  type: "checkin" | "milestone" | "levelup" | "comeback" | "curve";
  payload: Record<string, unknown>;
  photoUrl: string | null;
  caption: string;
  visibility: PostVisibility;
  proven: boolean;
  createdAt: string;
  author: AuthorView;
  mine: boolean;
  myReactions: ReactionKind[];
  /** Only present on the viewer's own posts. No public counts. */
  counts?: Partial<Record<ReactionKind, number>>;
  copyable: boolean;
  /** My preset reply on someone else's post. */
  myReply: ReplyKind | null;
  /** Only present on the viewer's own posts: who replied, privately. */
  replies?: Array<{ kind: ReplyKind; name: string; userId: string }>;
}

export interface FeedPage {
  posts: FeedPost[];
  nextCursor: string | null;
}

export interface CheckinResult {
  ok: true;
  checkinId: string;
  streak: number;
  totalDays: number;
  milestone: 7 | 30 | 100 | null;
  levelUp: { level: number; name: string } | null;
  newBadges: string[];
  comeback: boolean;
  allDone: boolean;
}

export type ActionError = { ok: false; error: string };

export interface PersonView {
  id: string;
  name: string;
  picture: string | null;
  /** Why they're shown: "Follows you", "2 mutual friends", "Under 5 km away"... */
  reason: string;
  relation: "none" | "pending" | "following";
  followsMe: boolean;
}

export interface FriendsData {
  nearbyOn: boolean;
  followBack: PersonView[];
  suggested: PersonView[];
  nearby: PersonView[];
  /** Mutual follows. */
  friends: PersonView[];
}
