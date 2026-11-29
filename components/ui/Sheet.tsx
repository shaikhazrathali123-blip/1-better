"use client";

import { Drawer } from "vaul";
import { cn } from "@/lib/utils";

/**
 * Bottom sheet (vaul): drag to dismiss with rubber-banding; the page
 * behind scales to ~0.94 with rounded corners.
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
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground setBackgroundColorOnScale={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]" />
        <Drawer.Content
          className={cn(
            "material hairline fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-app flex-col overflow-hidden rounded-t-sheet outline-none",
            className,
          )}
        >
          {/* Gold leaf hairline along the top edge */}
          <div aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#E8B04B]/70 to-transparent" />
          <div className="mx-auto mt-2.5 h-1 w-8 shrink-0 rounded-full bg-label3" aria-hidden />
          <div className="px-margin pb-3 pt-5">
            <div className="mb-2 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
              <span className="h-px w-6 bg-separator" aria-hidden />
            </div>
            <Drawer.Title className="display text-[28px] leading-tight">{title}</Drawer.Title>
            {description ? (
              <Drawer.Description className="mt-2 text-[14px] leading-relaxed text-label2">{description}</Drawer.Description>
            ) : (
              <Drawer.Description className="sr-only">{title}</Drawer.Description>
            )}
          </div>
          <div className="overflow-y-auto px-margin pb-[calc(24px+env(safe-area-inset-bottom))] pt-2">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
