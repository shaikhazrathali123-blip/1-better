import { ImageResponse } from "next/og";
import { Types } from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { minchoFor, minchoOptions } from "@/lib/og";
import { addDays, prettyDate } from "@/lib/dates";
import { isObjectId } from "@/lib/social";
import { Wrapped } from "@/models/Wrapped";

export const dynamic = "force-dynamic";

const MINCHO = "Mincho, serif";

/** Weekly Wrapped as a 9:16 editorial poster. Owner only: recaps are personal. */
export async function GET(_req: Request, { params }: { params: Promise<{ userId: string; week: string }> }) {
  const { userId, week } = await params;
  if (!isObjectId(userId) || !/^\d{4}-\d{2}-\d{2}$/.test(week)) return new Response("Not found", { status: 404 });
  const viewer = await getCurrentUser();
  if (viewer?.id !== userId) return new Response("Not found", { status: 404 });
  await connectDb();
  const w = await Wrapped.findOne({ userId: new Types.ObjectId(userId), weekStart: week }).lean();
  if (!w) return new Response("Not found", { status: 404 });
  const s = w.stats;

  const stats: Array<[string, string, string]> = [
    [`${s.daysShownUp}/7`, "Days shown up", "#F0A58F"],
    [String(s.habitsDone), "Votes cast", "#F4EFE6"],
    [String(s.twoMinSaves), "Two-minute saves", "#A9C77E"],
    [String(s.proofs), "Proofs taken", "#9DB8D9"],
    [String(s.streakEnd), `Day streak (${s.streakEnd - s.streakStart >= 0 ? "+" : ""}${s.streakEnd - s.streakStart})`, "#E8B04B"],
    [`${s.curveEnd.toFixed(2)}×`, "On the curve", "#A9C77E"],
  ];
  const font = await minchoFor(`${s.line}${stats.map((x) => x[0]).join("")}${s.bestHabit ?? ""}Weekly Wrapped37x`);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          backgroundColor: "#0E0D0C",
          backgroundImage: "radial-gradient(70% 40% at 100% 0%, rgba(217,74,106,0.35) 0%, transparent 70%), radial-gradient(80% 40% at 0% 100%, rgba(47,138,122,0.3) 0%, transparent 70%)",
          color: "#F4EFE6",
          padding: "110px 96px 100px",
        }}
      >

        <div style={{ display: "flex", alignItems: "center", fontSize: 26, letterSpacing: "0.3em", color: "rgba(244,239,230,0.6)" }}>
          <div style={{ display: "flex" }}>WEEKLY WRAPPED</div>
          <div style={{ display: "flex", flex: 1, height: 1, margin: "0 28px", background: "rgba(244,239,230,0.2)" }} />
          <div style={{ display: "flex" }}>
            {prettyDate(week).toUpperCase()} — {prettyDate(addDays(week, 6)).toUpperCase()}
          </div>
        </div>

        <div style={{ display: "flex", height: 10, width: 220, marginTop: 120, borderRadius: 10, background: "linear-gradient(90deg, #B7282E, #E2412B, #E8B04B)" }} />
        <div style={{ display: "flex", fontFamily: MINCHO, fontSize: 104, lineHeight: 1.05, marginTop: 50, letterSpacing: "-0.01em" }}>{s.line}</div>

        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 90, borderTop: "1px solid rgba(244,239,230,0.15)" }}>
          {stats.map(([v, l, c], i) => (
            <div
              key={l}
              style={{
                display: "flex",
                flexDirection: "column",
                width: "50%",
                padding: "40px 0",
                paddingLeft: i % 2 === 1 ? 40 : 0,
                borderBottom: "1px solid rgba(244,239,230,0.15)",
                borderLeft: i % 2 === 1 ? "1px solid rgba(244,239,230,0.15)" : "none",
              }}
            >
              <div style={{ display: "flex", fontFamily: MINCHO, fontSize: 128, lineHeight: 1, color: c }}>{v}</div>
              <div style={{ display: "flex", fontSize: 24, letterSpacing: "0.24em", color: "rgba(244,239,230,0.6)", marginTop: 16 }}>{l.toUpperCase()}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", marginTop: "auto", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontFamily: MINCHO, fontSize: 52 }}>37x</div>
          {s.bestHabit && (
            <div style={{ display: "flex", fontSize: 26, letterSpacing: "0.2em", color: "rgba(244,239,230,0.6)" }}>BEST · {s.bestHabit.toUpperCase()}</div>
          )}
        </div>
      </div>
    ),
    { width: 1080, height: 1920, ...minchoOptions(font), headers: { "Cache-Control": "private, max-age=300" } },
  );
}
