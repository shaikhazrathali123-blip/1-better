import { ImageResponse } from "next/og";
import { getCurrentUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { getStreak } from "@/lib/streaks";
import { archetypeFor, levelName } from "@/lib/identity";
import { formatMultiplier } from "@/lib/curve";
import { curveDataUri, flameDataUri, minchoFor, minchoOptions, tierFor } from "@/lib/og";
import { isObjectId } from "@/lib/social";
import { User, type IUser } from "@/models/User";

export const dynamic = "force-dynamic";

const SUMI = "#0E0D0C";
const WASHI = "#F4EFE6";
const MINCHO = "Mincho, serif";

/**
 * 9:16 share card styled like a fashion-house poster: a vermilion sun with
 * the flame, a Mincho streak numeral, the identity title and the 1% curve.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  if (!isObjectId(userId)) return new Response("Not found", { status: 404 });
  await connectDb();
  const [viewer, user] = await Promise.all([getCurrentUser(), User.findById(userId).lean<IUser>()]);
  if (!user) return new Response("Not found", { status: 404 });
  // Private accounts' cards are only generated for their owner.
  if (user.isPrivate && viewer?.id !== userId) return new Response("Not found", { status: 404 });

  const s = await getStreak(userId);
  const tier = s.state === "embers" ? "ember" : tierFor(s.current);
  const archetype = archetypeFor(user.identity);
  const level = levelName(user.identityLevel);
  const mult = formatMultiplier(s.totalDays);
  const streak = String(s.current);
  const font = await minchoFor(`${streak}${archetype}${mult}37x`);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          backgroundColor: SUMI,
          backgroundImage: "radial-gradient(60% 35% at 50% 30%, rgba(226,65,43,0.22) 0%, transparent 70%), radial-gradient(80% 40% at 0% 100%, rgba(46,74,125,0.28) 0%, transparent 70%)",
          color: WASHI,
          padding: "110px 96px 100px",
        }}
      >
        {/* Masthead */}
        <div style={{ display: "flex", alignItems: "center", fontSize: 26, letterSpacing: "0.3em", color: "rgba(244,239,230,0.6)" }}>
          <div style={{ display: "flex" }}>VOL. 01</div>
          <div style={{ display: "flex", flex: 1, height: 1, margin: "0 28px", background: "rgba(244,239,230,0.2)" }} />
          <div style={{ display: "flex" }}>{level.toUpperCase()}</div>
        </div>


        {/* Sun + flame */}
        <div style={{ display: "flex", position: "relative", width: 440, height: 440, marginTop: 120, alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              position: "absolute",
              width: 440,
              height: 440,
              borderRadius: 9999,
              background: "radial-gradient(circle at 40% 35%, #EE6A4A 0%, #E2412B 45%, #B7282E 100%)",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={flameDataUri(tier === "ember" ? "gold" : tier)} width={210} height={273} alt="" style={{ position: "relative" }} />
        </div>

        {/* Streak */}
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: 90 }}>
          <div style={{ display: "flex", fontFamily: MINCHO, fontSize: 340, lineHeight: 0.85, letterSpacing: "-0.03em" }}>{streak}</div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 36, marginBottom: 24 }}>
            <div style={{ display: "flex", fontSize: 26, letterSpacing: "0.28em", color: "rgba(244,239,230,0.7)" }}>DAY STREAK</div>
          </div>
        </div>

        <div style={{ display: "flex", height: 1, width: 140, background: "#E8B04B", marginTop: 60 }} />
        <div style={{ display: "flex", fontFamily: MINCHO, fontSize: 76, marginTop: 40, lineHeight: 1.05 }}>{archetype}</div>

        {/* Curve */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 60 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={curveDataUri(s.totalDays)} width={888} height={300} alt="" />
          <div style={{ display: "flex", alignItems: "baseline", marginTop: 22 }}>
            <div style={{ display: "flex", fontFamily: MINCHO, fontSize: 60, color: "#A9C77E" }}>{mult}</div>
            <div style={{ display: "flex", fontSize: 26, letterSpacing: "0.26em", color: "rgba(244,239,230,0.6)", marginLeft: 22 }}>ON THE 1% CURVE</div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", marginTop: "auto", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontFamily: MINCHO, fontSize: 52 }}>37x</div>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: "0.26em", color: "rgba(244,239,230,0.5)" }}>GET 1% BETTER EVERY DAY</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, ...minchoOptions(font), headers: { "Cache-Control": "private, max-age=60" } },
  );
}
