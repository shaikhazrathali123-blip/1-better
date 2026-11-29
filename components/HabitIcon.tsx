import {
  BedDouble,
  Bike,
  BookOpen,
  Brain,
  Droplets,
  Dumbbell,
  Egg,
  Footprints,
  GlassWater,
  Heart,
  Leaf,
  MoonStar,
  PersonStanding,
  PhoneOff,
  Scissors,
  Shirt,
  Smile,
  Sparkles,
  Sun,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { TRACKS, type Track } from "@/lib/presets";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  BedDouble,
  Bike,
  BookOpen,
  Brain,
  Droplets,
  Dumbbell,
  Egg,
  Footprints,
  GlassWater,
  Heart,
  Leaf,
  MoonStar,
  PersonStanding,
  PhoneOff,
  Scissors,
  Shirt,
  Smile,
  Sparkles,
  Sun,
  Wind,
};

export function iconFor(name: string): LucideIcon {
  return ICONS[name] ?? Sparkles;
}

/** Rounded-square icon tile in the habit's track gradient. */
export function HabitIcon({
  icon,
  track,
  size = 44,
  className,
  plain,
}: {
  icon: string;
  track: Track;
  size?: number;
  className?: string;
  plain?: boolean;
}) {
  const Icon = iconFor(icon);
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center text-white", className)}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: plain ? "rgba(255,255,255,0.22)" : TRACKS[track].gradient,
        boxShadow: plain ? undefined : "inset 0 1px 0 rgba(255,255,255,0.25), 0 6px 16px -8px " + TRACKS[track].from,
      }}
    >
      <Icon style={{ width: size * 0.46, height: size * 0.46 }} strokeWidth={1.75} />
    </span>
  );
}
