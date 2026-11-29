import { ImageResponse } from "next/og";
import { flameDataUri } from "@/lib/og";

export const dynamic = "force-static";

// Physical pixel sizes for the iOS launch screens declared in app/layout.tsx.
const SIZES = ["1320x2868", "1290x2796", "1206x2622", "1179x2556", "1170x2532", "1125x2436", "828x1792", "750x1334"];

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  if (!SIZES.includes(size)) return new Response("Not found", { status: 404 });
  const [w, h] = size.split("x").map(Number) as [number, number];
  const flame = Math.round(w * 0.26);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#000" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={flameDataUri("ember")} width={flame} height={Math.round(flame * 1.3)} alt="" />
        <div style={{ marginTop: w * 0.08, color: "#fff", fontSize: w * 0.075, fontWeight: 700, letterSpacing: "-0.03em" }}>37x</div>
      </div>
    ),
    { width: w, height: h },
  );
}
