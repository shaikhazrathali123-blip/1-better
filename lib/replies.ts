/** Preset replies instead of open comments: warm, low-pressure, no moderation queue. */
export const REPLY_KINDS = ["joining", "proud", "together", "inspired"] as const;
export type ReplyKind = (typeof REPLY_KINDS)[number];

export const REPLIES: Record<ReplyKind, string> = {
  joining: "Same habit, joining you",
  proud: "Proud of you",
  together: "Tomorrow, together",
  inspired: "This made me show up",
};
