import Image from "next/image";
import { initials } from "@/lib/utils";
import { cn } from "@/lib/utils";

/** User avatar: Google photo, or initials on a warm gradient. */
export function Avatar({
  name,
  picture,
  size = 40,
  className,
}: {
  name: string;
  picture: string | null;
  size?: number;
  className?: string;
}) {
  if (picture) {
    return (
      <Image
        src={picture}
        alt=""
        width={size}
        height={size}
        className={cn("shrink-0 rounded-full object-cover", className)}
        style={{ width: size, height: size }}
        referrerPolicy="no-referrer"
        unoptimized={picture.includes("googleusercontent.com")}
      />
    );
  }
  // Stable colour from the name, drawn from a traditional Japanese palette.
  const PALETTE: Array<[string, string]> = [
    ["#B7282E", "#E2412B"], // beni / shu
    ["#2E4A7D", "#5B7DB1"], // ai / indigo
    ["#5E7F3A", "#7FA650"], // matcha
    ["#7B5EA7", "#A88BC9"], // fuji / wisteria
    ["#B97C2A", "#E8B04B"], // kin / gold
    ["#2F6F66", "#2F8A7A"], // aotake
    ["#A8475C", "#D94A6A"], // ume
  ];
  const [c1, c2] = PALETTE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length]!;
  return (
    <span
      className={cn("display flex shrink-0 items-center justify-center rounded-full text-[#FBF0E6]", className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, ${c1}, ${c2})`,
      }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
