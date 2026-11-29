"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useAnimationControls } from "framer-motion";
import { ChartNoAxesColumn, Flame, User, Users, type LucideIcon } from "lucide-react";
import { spring, springSnappy } from "@/lib/motion";
import { cn } from "@/lib/utils";

const TABS: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/today", label: "Today", icon: Flame },
  { href: "/feed", label: "Circle", icon: Users },
  { href: "/progress", label: "Growth", icon: ChartNoAxesColumn },
  { href: "/you", label: "You", icon: User },
];

function Tab({ href, label, icon: Icon, active }: (typeof TABS)[number] & { active: boolean }) {
  const controls = useAnimationControls();
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      aria-label={label}
      onClick={() => controls.start({ scale: [1, 0.84, 1.1, 1], transition: { duration: 0.42, times: [0, 0.3, 0.65, 1] } })}
      className="relative flex flex-1 flex-col items-center justify-center gap-1 pb-1 pt-2"
    >
      <motion.span animate={controls} transition={springSnappy} className="relative">
        <Icon className={cn("h-[22px] w-[22px] transition-colors duration-300", active ? "text-label" : "text-label3")} strokeWidth={1.5} />
      </motion.span>
      <span className={cn("text-[9px] font-bold uppercase tracking-[0.2em] transition-colors duration-300", active ? "text-label" : "text-label3")}>
        {label}
      </span>
      {/* Hinomaru: the active tab gets a single vermilion dot */}
      <span className="flex h-1.5 items-center">
        {active && <motion.span layoutId="tab-dot" transition={spring} className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_10px_rgba(226,65,43,0.8)]" />}
      </span>
    </Link>
  );
}

/** Floating frosted tab bar with a hinomaru dot indicator. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 z-40 mx-auto max-w-app px-5" style={{ bottom: "calc(12px + env(safe-area-inset-bottom))" }}>
      <div className="material hairline flex h-[64px] items-center rounded-[22px] px-2 shadow-[0_18px_50px_-16px_rgba(0,0,0,0.55)]">
        {TABS.map((t) => (
          <Tab key={t.href} {...t} active={pathname === t.href || pathname.startsWith(`${t.href}/`)} />
        ))}
      </div>
    </nav>
  );
}
