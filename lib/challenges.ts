import type { HabitIconName, Track } from "./presets";

/**
 * Community challenges: themed runs anyone can join at any time. The page
 * shows one shared counter ("N showed up today"), never a leaderboard.
 */
export interface ChallengeDef {
  key: string;
  title: string;
  blurb: string;
  track: Track;
  days: number;
  icon: HabitIconName;
  habit: { title: string; stackAnchor: string; twoMinVersion: string };
}

export const CHALLENGES: ChallengeDef[] = [
  {
    key: "walk-30",
    title: "30 days of 10-minute walks",
    blurb: "Ten minutes outside, every day for a month.",
    track: "vital",
    days: 30,
    icon: "Footprints",
    habit: { title: "10-minute walk", stackAnchor: "finish lunch", twoMinVersion: "Walk to the end of the street" },
  },
  {
    key: "spf-14",
    title: "14 days of SPF",
    blurb: "Two weeks of never skipping sunscreen.",
    track: "glow",
    days: 14,
    icon: "Sun",
    habit: { title: "SPF every morning", stackAnchor: "brush my teeth", twoMinVersion: "SPF on face only" },
  },
  {
    key: "water-7",
    title: "7 days of 8 glasses",
    blurb: "One week, fully hydrated.",
    track: "glow",
    days: 7,
    icon: "GlassWater",
    habit: { title: "8 glasses of water", stackAnchor: "sit down at my desk", twoMinVersion: "Drink one full glass" },
  },
  {
    key: "sleep-21",
    title: "21 nights in bed by 11",
    blurb: "Three weeks to reset your sleep.",
    track: "vital",
    days: 21,
    icon: "BedDouble",
    habit: { title: "In bed by 11pm", stackAnchor: "set my alarm", twoMinVersion: "Lights off by 11:30" },
  },
  {
    key: "sunlight-7",
    title: "7 mornings of sunlight",
    blurb: "Light before screens, for a week.",
    track: "vital",
    days: 7,
    icon: "Sun",
    habit: { title: "Morning sunlight", stackAnchor: "wake up", twoMinVersion: "Step outside for 2 minutes" },
  },
  {
    key: "phone-14",
    title: "14 nights phone-free in bed",
    blurb: "Two weeks of the phone across the room.",
    track: "vital",
    days: 14,
    icon: "PhoneOff",
    habit: { title: "No phone in bed", stackAnchor: "get into bed", twoMinVersion: "Phone across the room" },
  },
];

export const CHALLENGE_KEYS = CHALLENGES.map((c) => c.key) as [string, ...string[]];

export function challengeByKey(key: string | null | undefined): ChallengeDef | null {
  return CHALLENGES.find((c) => c.key === key) ?? null;
}
