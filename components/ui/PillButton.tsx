"use client";

import { forwardRef } from "react";
import type { HTMLMotionProps } from "framer-motion";
import { LoaderCircle } from "lucide-react";
import { Pressable } from "./Pressable";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "white" | "ghost" | "destructive";
type Size = "lg" | "md" | "sm";

// Fashion-house buttons: tracked uppercase labels, quiet shapes, one colour.
const variants: Record<Variant, string> = {
  primary: "bg-grad-brand text-[#FBF0E6] shadow-[0_14px_30px_-14px_rgba(226,65,43,0.75),inset_0_1px_0_rgba(255,255,255,0.18)]",
  secondary: "bg-transparent text-label shadow-[inset_0_0_0_1px_var(--hairline)]",
  white: "bg-[#F4EFE6] text-[#1A1714]",
  ghost: "bg-transparent text-label2",
  destructive: "bg-transparent text-[#C4372B] shadow-[inset_0_0_0_1px_rgba(196,55,43,0.4)]",
};
const sizes: Record<Size, string> = {
  lg: "h-14 rounded-[16px] px-7 text-[13px] tracking-[0.2em]",
  md: "h-11 rounded-[14px] px-5 text-[12px] tracking-[0.18em]",
  sm: "h-8 rounded-[10px] px-3.5 text-[10px] tracking-[0.16em]",
};

export interface PillButtonProps extends HTMLMotionProps<"button"> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
}

export const PillButton = forwardRef<HTMLButtonElement, PillButtonProps>(function PillButton(
  { variant = "primary", size = "lg", loading, block, className, children, disabled, ...props },
  ref,
) {
  return (
    <Pressable
      ref={ref}
      disabled={disabled || loading}
      className={cn("relative inline-flex items-center justify-center gap-2 font-bold uppercase", variants[variant], sizes[size], block && "w-full", className)}
      {...props}
    >
      {loading ? <LoaderCircle className="h-5 w-5 animate-spin" strokeWidth={2} /> : (children as React.ReactNode)}
    </Pressable>
  );
});
