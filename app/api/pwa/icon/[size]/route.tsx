import { ImageResponse } from "next/og";
import { flameDataUri } from "@/lib/og";

export const dynamic = "force-static";

const SIZES = ["192", "512", "maskable-192", "maskable-512", "180"] as const;

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

/** App icons: the flame on black. Maskable icons keep the flame inside the safe zone. */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  if (!(SIZES as readonly string[]).includes(size)) return new Response("Not found", { status: 404 });
  const maskable = size.startsWith("maskable");
  const px = Number(size.replace("maskable-", ""));
  const flame = Math.round(px * (maskable ? 0.42 : 0.56));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 60%, #3a1208 0%, #000 62%)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={flameDataUri("ember")} width={flame} height={Math.round(flame * 1.3)} alt="" />
      </div>
    ),
    { width: px, height: px },
  );
}
