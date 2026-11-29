"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { FrostedNavBar } from "./FrostedNavBar";

/**
 * Editorial large title: tracked kicker, Mincho display title,.
 * Collapses into a frosted nav bar on scroll.
 */
export function LargeTitle({
  title,
  eyebrow,
  right,
  back,
}: {
  title: string;
  eyebrow?: string;
  right?: React.ReactNode;
  back?: string | true;
}) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const progress = useTransform(scrollY, [32, 72], [0, 1], { clamp: true });
  const titleOpacity = useTransform(scrollY, [0, 56], [1, 0], { clamp: true });
  const titleY = useTransform(scrollY, [0, 80], [0, -10], { clamp: true });
  const titleScale = useTransform(scrollY, [-120, 0], [1.1, 1], { clamp: true });

  return (
    <>
      <FrostedNavBar title={title} progress={progress} back={back} right={right} />
      <header className="pt-safe relative">
        <div className="h-11" />
        <motion.div
          className="relative origin-left px-margin pb-4 pt-3"
          style={reduce ? undefined : { opacity: titleOpacity, y: titleY, scale: titleScale }}
        >
          {eyebrow && (
            <div className="mb-2 flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
              <span className="eyebrow">{eyebrow}</span>
            </div>
          )}
          <h1 className="display pr-14 text-large-title">{title}</h1>
        </motion.div>
      </header>
    </>
  );
}
