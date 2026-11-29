export type Track = "glow" | "vital";

export interface HabitPreset {
  key: string;
  title: string;
  track: Track;
  icon: HabitIconName;
  stackAnchor: string;
  twoMinVersion: string;
}

/** Icon names map to lucide-react components in components/HabitIcon.tsx. */
export const HABIT_ICONS = [
  "Sparkles",
  "MoonStar",
  "GlassWater",
  "PersonStanding",
  "Scissors",
  "Shirt",
  "Dumbbell",
  "Footprints",
  "BedDouble",
  "Egg",
  "Sun",
  "PhoneOff",
  "Heart",
  "Leaf",
  "BookOpen",
  "Brain",
  "Bike",
  "Droplets",
  "Smile",
  "Wind",
] as const;
export type HabitIconName = (typeof HABIT_ICONS)[number];

export const PRESETS: HabitPreset[] = [
  // GLOW: looks
  { key: "morning-skincare", title: "Morning skincare", track: "glow", icon: "Sparkles", stackAnchor: "brush my teeth", twoMinVersion: "Cleanser and SPF only" },
  { key: "night-skincare", title: "Night skincare", track: "glow", icon: "MoonStar", stackAnchor: "change into pyjamas", twoMinVersion: "Cleanse and moisturise" },
  { key: "water", title: "8 glasses of water", track: "glow", icon: "GlassWater", stackAnchor: "sit down at my desk", twoMinVersion: "Drink one full glass" },
  { key: "posture", title: "Posture check", track: "glow", icon: "PersonStanding", stackAnchor: "open my laptop", twoMinVersion: "Shoulders back for three breaths" },
  { key: "grooming", title: "Grooming routine", track: "glow", icon: "Scissors", stackAnchor: "get out of the shower", twoMinVersion: "Two minutes of tidy-up" },
  { key: "outfit", title: "Plan tomorrow's outfit", track: "glow", icon: "Shirt", stackAnchor: "finish dinner", twoMinVersion: "Pick just the top" },
  // VITAL: health
  { key: "workout", title: "Workout", track: "vital", icon: "Dumbbell", stackAnchor: "get home", twoMinVersion: "Put on workout clothes" },
  { key: "steps", title: "8k steps", track: "vital", icon: "Footprints", stackAnchor: "finish lunch", twoMinVersion: "Walk around the block" },
  { key: "sleep", title: "Sleep by 11pm", track: "vital", icon: "BedDouble", stackAnchor: "set my alarm", twoMinVersion: "Lights off by 11:30" },
  { key: "protein", title: "Protein goal", track: "vital", icon: "Egg", stackAnchor: "plan my meals", twoMinVersion: "Add protein to one meal" },
  { key: "sunlight", title: "10 min sunlight", track: "vital", icon: "Sun", stackAnchor: "wake up", twoMinVersion: "Step outside for 2 minutes" },
  { key: "no-phone", title: "No phone in bed", track: "vital", icon: "PhoneOff", stackAnchor: "get into bed", twoMinVersion: "Phone across the room" },
];

export const TRACKS: Record<Track, { name: string; from: string; to: string; gradient: string }> = {
  glow: { name: "Glow", from: "#D94A6A", to: "#F0A58F", gradient: "linear-gradient(90deg, #D94A6A, #F0A58F)" },
  vital: { name: "Vital", from: "#7FA650", to: "#2F8A7A", gradient: "linear-gradient(90deg, #7FA650, #2F8A7A)" },
};
