/** The 1% curve. `days` = total days shown up. */
export const keepGoing = (days: number) => Math.pow(1.01, days);
export const ifYouQuit = (days: number) => Math.pow(0.99, days);

export function multiplier(days: number): number {
  return Math.round(keepGoing(days) * 100) / 100;
}

export function formatMultiplier(days: number): string {
  return `${multiplier(days).toFixed(2)}×`;
}

/** Sampled points for charts: [day, keepGoing, quit]. */
export function curvePoints(horizon = 365, step = 1): Array<[number, number, number]> {
  const pts: Array<[number, number, number]> = [];
  for (let d = 0; d <= horizon; d += step) pts.push([d, keepGoing(d), ifYouQuit(d)]);
  return pts;
}
