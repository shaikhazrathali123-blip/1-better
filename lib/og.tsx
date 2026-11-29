/** Shared pieces for next/og images (icons, splash, share cards). */

type Tier = "ember" | "gold" | "blue";

const P: Record<Tier, { o: [string, string]; m: [string, string]; c: [string, string]; glow: string }> = {
  ember: { o: ["#B7282E", "#E2412B"], m: ["#E2412B", "#EE7A3B"], c: ["#E8B04B", "#FBEBC5"], glow: "#D9472B" },
  gold: { o: ["#C9852E", "#E8B04B"], m: ["#E2B04B", "#F3D9A0"], c: ["#FBF0D6", "#FFFFFF"], glow: "#D9A13B" },
  blue: { o: ["#2E4A7D", "#9DB8D9"], m: ["#9DB8D9", "#D5E2F0"], c: ["#EEF3F8", "#FFFFFF"], glow: "#9DB8D9" },
};

export function tierFor(streak: number): Tier {
  return streak >= 100 ? "blue" : streak >= 30 ? "gold" : "ember";
}

export function flameDataUri(tier: Tier = "ember"): string {
  const p = P[tier];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 130"><defs><linearGradient id="o" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${p.o[0]}"/><stop offset="1" stop-color="${p.o[1]}"/></linearGradient><linearGradient id="m" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${p.m[0]}"/><stop offset="1" stop-color="${p.m[1]}"/></linearGradient><radialGradient id="c" cx="0.5" cy="0.8" r="0.7"><stop offset="0" stop-color="${p.c[1]}"/><stop offset="1" stop-color="${p.c[0]}"/></radialGradient></defs><path fill="url(#o)" d="M50 2C58 26 86 44 88 78C90 108 72 128 50 128C28 128 10 110 12 82C13 62 26 52 30 34C38 44 40 52 40 62C46 46 50 24 50 2Z"/><path fill="url(#m)" d="M50 40C56 56 74 68 74 92C74 112 63 124 50 124C37 124 26 113 26 96C26 82 34 74 37 62C42 70 44 76 44 84C48 72 51 58 50 40Z"/><path fill="url(#c)" d="M50 74C54 84 62 92 62 104C62 115 57 122 50 122C43 122 38 116 38 106C38 98 43 92 45 86C47 90 48 93 48 97C50 90 51 82 50 74Z"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export function glowColor(tier: Tier = "ember") {
  return P[tier].glow;
}

/** Curve sparkline as an SVG data URI (1.01^d vs 0.99^d up to `days`). */
export function curveDataUri(days: number, w = 900, h = 360): string {
  const horizon = Math.max(30, Math.min(365, Math.round(days * 1.6)));
  const ymax = Math.pow(1.01, horizon) * 1.05;
  const pt = (d: number, v: number) => `${((d / horizon) * w).toFixed(1)},${(h - (v / ymax) * h).toFixed(1)}`;
  let up = "";
  let down = "";
  for (let d = 0; d <= horizon; d += Math.max(1, Math.round(horizon / 90))) {
    up += `${up ? "L" : "M"}${pt(d, Math.pow(1.01, d))}`;
    down += `${down ? "L" : "M"}${pt(d, Math.pow(0.99, d))}`;
  }
  const [mx, my] = pt(Math.min(days, horizon), Math.pow(1.01, Math.min(days, horizon))).split(",");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="#E2412B"/><stop offset="0.6" stop-color="#B7282E"/><stop offset="1" stop-color="#E8B04B"/></linearGradient></defs><path d="${down}" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="5" stroke-dasharray="10 12"/><path d="${up}" fill="none" stroke="url(#l)" stroke-width="10" stroke-linecap="round"/><circle cx="${mx}" cy="${my}" r="16" fill="#fff" stroke="#B7282E" stroke-width="8"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

const fontCache = new Map<string, ArrayBuffer | null>();

/**
 * Shippori Mincho subset containing exactly the glyphs in `text` (kanji
 * included), fetched from Google Fonts for next/og. Returns null on any
 * failure so images still render with the default font.
 */
export async function minchoFor(text: string): Promise<ArrayBuffer | null> {
  const chars = [...new Set(text)].sort().join("");
  if (fontCache.has(chars)) return fontCache.get(chars)!;
  let data: ArrayBuffer | null = null;
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500&text=${encodeURIComponent(chars)}`,
      { signal: AbortSignal.timeout(3000) },
    ).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (url) data = await fetch(url, { signal: AbortSignal.timeout(3000) }).then((r) => r.arrayBuffer());
  } catch {
    data = null;
  }
  if (fontCache.size > 50) fontCache.clear();
  fontCache.set(chars, data);
  return data;
}

export function minchoOptions(data: ArrayBuffer | null) {
  return data ? { fonts: [{ name: "Mincho", data, weight: 500 as const, style: "normal" as const }] } : {};
}
