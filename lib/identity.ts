export const IDENTITIES = [
  { key: "body", statement: "I'm someone who takes care of my body", archetype: "The Body Keeper" },
  { key: "daily", statement: "I'm someone who shows up every day", archetype: "The Daily Builder" },
  { key: "glow", statement: "I'm someone who glows inside and out", archetype: "The Glow Builder" },
] as const;

export function archetypeFor(statement: string | null | undefined): string {
  const hit = IDENTITIES.find((i) => i.statement === statement);
  return hit?.archetype ?? "The Builder";
}

/** "I'm someone who takes care of my body" → "takes care of your body". */
export function identityPhrase(statement: string | null | undefined): string {
  if (!statement) return "shows up";
  const rest = statement.replace(/^i['’]?m someone who\s+/i, "").replace(/^i am someone who\s+/i, "");
  return rest.replace(/\bmy\b/gi, "your").replace(/\bmyself\b/gi, "yourself").replace(/[.!]+$/, "");
}

/** Copy after a check-in: "Vote cast. You're becoming someone who glows." */
export function voteMessage(statement: string | null | undefined): string {
  let phrase = identityPhrase(statement);
  if (/^glows inside and out$/i.test(phrase)) phrase = "glows";
  return `Vote cast. You're becoming someone who ${phrase}.`;
}

/** Identity levels: by total days shown up. 365 is a special Legend edition. */
export const LEVELS = [
  { min: 0, name: "Seed" },
  { min: 7, name: "Sprout" },
  { min: 30, name: "Builder" },
  { min: 60, name: "Compounder" },
  { min: 100, name: "Legend" },
  { min: 365, name: "Legend ✦" },
] as const;

export function levelFor(totalDays: number): number {
  let lvl = 0;
  LEVELS.forEach((l, i) => {
    if (totalDays >= l.min) lvl = i;
  });
  return lvl;
}

export function levelName(level: number): string {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level))]!.name;
}

export function nextLevel(totalDays: number): { name: string; at: number } | null {
  const next = LEVELS.find((l) => l.min > totalDays);
  return next ? { name: next.name, at: next.min } : null;
}
