export const REACTION_KINDS = ["fire", "respect", "compounding", "gotyou"] as const;
export type ReactionKind = (typeof REACTION_KINDS)[number];

export const REACTIONS: Record<ReactionKind, { emoji: string; label: string }> = {
  fire: { emoji: "🔥", label: "Fire" },
  respect: { emoji: "💪", label: "Respect" },
  compounding: { emoji: "📈", label: "Compounding" },
  gotyou: { emoji: "🫂", label: "Got you" },
};
