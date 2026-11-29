/** Client-safe badge catalogue. */
export interface BadgeDef {
  kind: string;
  title: string;
  description: string;
  icon: "Check" | "Flame" | "Trophy" | "Crown" | "Camera" | "Medal" | "RefreshCw" | "Timer" | "Star" | "Zap";
  gradient: string;
}

export const BADGES: BadgeDef[] = [
  { kind: "first_checkin", title: "First vote", description: "Your first check-in", icon: "Check", gradient: "linear-gradient(135deg,#E2412B,#B7282E)" },
  { kind: "first_two_min", title: "Two minutes", description: "Saved a day with the 2-minute version", icon: "Timer", gradient: "linear-gradient(135deg,#7FA650,#2F8A7A)" },
  { kind: "perfect_day", title: "Full house", description: "Every habit done in one day", icon: "Star", gradient: "linear-gradient(135deg,#E8B04B,#D98A2B)" },
  { kind: "streak_7", title: "One week", description: "7-day streak", icon: "Flame", gradient: "linear-gradient(135deg,#E2412B,#B7282E)" },
  { kind: "streak_30", title: "Thirty", description: "30-day streak", icon: "Trophy", gradient: "linear-gradient(135deg,#E8B04B,#E2412B)" },
  { kind: "streak_100", title: "Triple digits", description: "100-day streak", icon: "Crown", gradient: "linear-gradient(135deg,#9DB8D9,#7B5EA7)" },
  { kind: "first_proof", title: "Proven", description: "Your first Daily Proof", icon: "Camera", gradient: "linear-gradient(135deg,#D94A6A,#F0A58F)" },
  { kind: "proofs_50", title: "Fifty proofs", description: "50 Daily Proofs", icon: "Medal", gradient: "linear-gradient(135deg,#7B5EA7,#D94A6A)" },
  { kind: "first_comeback", title: "Comeback", description: "Came back after a miss", icon: "RefreshCw", gradient: "linear-gradient(135deg,#2E4A7D,#9DB8D9)" },
  { kind: "curve_1_5", title: "1.5× you", description: "Your curve passed 1.5×", icon: "Zap", gradient: "linear-gradient(135deg,#7FA650,#E8B04B)" },
];

export const badgeDef = (kind: string) => BADGES.find((b) => b.kind === kind);
