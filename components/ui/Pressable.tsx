"use client";

import { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { press, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Any tappable thing: scales to 0.96 on press and springs back. */
export const Pressable = forwardRef<HTMLButtonElement, HTMLMotionProps<"button">>(function Pressable(
  { className, type = "button", ...props },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      whileTap={props.disabled ? undefined : press}
      transition={spring}
      className={cn("touch-manipulation outline-none disabled:opacity-40", className)}
      {...props}
    />
  );
});
