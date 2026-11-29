"use client";

import { useEffect, useState } from "react";
import { Drawer } from "vaul";
import { cn } from "@/lib/utils";

/** Gap kept between the top of the visible screen and the sheet. */
const TOP_GAP = 12;

/**
 * Where the on-screen keyboard is, from the visual viewport.
 *
 * iOS doesn't resize the page when the keyboard opens: it shrinks and scrolls
 * the *visual* viewport instead, so a `bottom: 0` sheet ends up behind the
 * keyboard and iOS scrolls the page to compensate, pushing the sheet's top
 * off screen. We pin the sheet to the bottom of what's actually visible.
 */
function useKeyboard(active: boolean) {
  const [kb, setKb] = useState<{ inset: number; height: number } | null>(null);
  useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!active || !vv) return;
    const update = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      // Ignore small changes (browser chrome showing/hiding).
      setKb(inset > 80 ? { inset, height: vv.height } : null);
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      setKb(null);
    };
  }, [active]);
  return kb;
}

/** Keep the focused field in view inside the sheet once the keyboard has opened. */
function revealFocused(e: React.FocusEvent<HTMLDivElement>) {
  const el = e.target as HTMLElement;
  if (!el.matches("input, textarea, select, [contenteditable='true']")) return;
  window.setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 320);
}

/**
 * Bottom sheet (vaul): drag to dismiss with rubber-banding; the page
 * behind scales to ~0.94 with rounded corners. Keyboard-aware on iOS.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const kb = useKeyboard(open);

  return (
    <Drawer.Root
      open={open}
      onOpenChange={onOpenChange}
      shouldScaleBackground
      setBackgroundColorOnScale={false}
      // We position around the keyboard ourselves (vaul's version breaks on iOS).
      repositionInputs={false}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]" />
        <Drawer.Content
          className={cn(
            "material hairline fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-app flex-col overflow-hidden rounded-t-sheet outline-none",
            // With the keyboard up, a near-solid sheet reads better than frosted glass.
            kb && "bg-bg/95",
            className,
          )}
          style={kb ? { bottom: kb.inset, maxHeight: kb.height - TOP_GAP } : undefined}
        >
          {/* Gold leaf hairline along the top edge */}
          <div aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#E8B04B]/70 to-transparent" />
          <div className="mx-auto mt-2.5 h-1 w-8 shrink-0 rounded-full bg-label3" aria-hidden />
          <div className={cn("shrink-0 px-margin", kb ? "pb-2 pt-3" : "pb-3 pt-5")}>
            {!kb && (
              <div className="mb-2 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
                <span className="h-px w-6 bg-separator" aria-hidden />
              </div>
            )}
            <Drawer.Title className={cn("display leading-tight", kb ? "text-[20px]" : "text-[28px]")}>{title}</Drawer.Title>
            {description && !kb ? (
              <Drawer.Description className="mt-2 text-[14px] leading-relaxed text-label2">{description}</Drawer.Description>
            ) : (
              <Drawer.Description className="sr-only">{description ?? title}</Drawer.Description>
            )}
          </div>
          <div
            onFocus={revealFocused}
            className={cn(
              "min-h-0 flex-1 overflow-y-auto overscroll-contain px-margin pt-2",
              kb ? "pb-4" : "pb-[calc(24px+env(safe-area-inset-bottom))]",
            )}
          >
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
