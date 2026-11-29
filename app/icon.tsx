import { ImageResponse } from "next/og";
import { flameDataUri } from "@/lib/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#000", borderRadius: 14 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={flameDataUri("ember")} width={40} height={52} alt="" />
      </div>
    ),
    size,
  );
}
