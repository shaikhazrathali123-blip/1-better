"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, type MotionValue } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { Pressable } from "./Pressable";

/**
 * Frosted top bar. `progress` (0→1) fades in the material + centred
 * 17px title as the large title scrolls away.
 */
export function FrostedNavBar({
  title,
  progress,
  back,
  right,
}: {
  title: string;
  progress?: MotionValue<number>;
  back?: string | true;
  right?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40">
      <motion.div className="material hairline-b absolute inset-0" style={{ opacity: progress ?? 1 }} />
      <div className="pt-safe relative">
        <div className="pointer-events-auto mx-auto grid h-11 max-w-app grid-cols-[1fr_auto_1fr] items-center gap-2 px-2">
          <div className="flex min-w-0 justify-start">
            {back &&
              (typeof back === "string" ? (
                <Link href={back} className="flex items-center text-body text-accent">
                  <ChevronLeft className="h-7 w-7" strokeWidth={2} />
                  <span className="-ml-1">Back</span>
                </Link>
              ) : (
                <Pressable onClick={() => router.back()} className="flex items-center text-body text-accent" aria-label="Back">
                  <ChevronLeft className="h-7 w-7" strokeWidth={2} />
                  <span className="-ml-1">Back</span>
                </Pressable>
              ))}
          </div>
          <motion.div className="display max-w-[200px] truncate text-center text-[17px]" style={{ opacity: progress ?? 1 }}>
            {title}
          </motion.div>
          <div className="flex min-w-0 justify-end whitespace-nowrap pr-2">{right}</div>
        </div>
      </div>
    </div>
  );
}
