"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { MessageCircleHeart } from "lucide-react";
import { setReply } from "@/actions/community";
import { REPLIES, REPLY_KINDS, type ReplyKind } from "@/lib/replies";
import { springSnappy } from "@/lib/motion";
import { cn, vibrate } from "@/lib/utils";
import { Sheet } from "./ui/Sheet";
import { useToast } from "./ui/Toast";

/**
 * Preset replies instead of open comments. Only the post's owner sees
 * them, so there's no pile-on and nothing to moderate.
 */
export function ReplyButton({ postId, authorName, initial }: { postId: string; authorName: string; initial: ReplyKind | null }) {
  const [open, setOpen] = useState(false);
  const [mine, setMine] = useState<ReplyKind | null>(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const first = authorName.split(" ")[0] ?? authorName;

  const choose = (k: ReplyKind | null) =>
    start(async () => {
      vibrate(6);
      const r = await setReply({ postId, kind: k });
      if (!r.ok) return toast("Couldn't send that.");
      setMine(r.kind);
      setOpen(false);
      if (r.kind) toast(`Sent to ${first}. Only they see it.`);
    });

  return (
    <>
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        transition={springSnappy}
        onClick={() => setOpen(true)}
        aria-label={mine ? `Your reply: ${REPLIES[mine]}` : "Reply"}
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
          mine ? "bg-accent/10 text-accent shadow-[inset_0_0_0_1px_rgba(226,65,43,0.55)]" : "text-label2 shadow-[inset_0_0_0_1px_var(--hairline)]",
        )}
      >
        <MessageCircleHeart className="h-4 w-4" strokeWidth={2} />
      </motion.button>
      <Sheet open={open} onOpenChange={setOpen} title={`Reply to ${first}`} description="Pick one. Only they will see it.">
        <div className="space-y-2.5">
          {REPLY_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              disabled={pending}
              onClick={() => choose(k)}
              className={cn(
                "display flex h-14 w-full items-center rounded-[16px] px-5 text-left text-[18px] transition-colors active:bg-fill",
                mine === k ? "bg-accent/10 shadow-[inset_0_0_0_1px_rgba(226,65,43,0.55)]" : "shadow-[inset_0_0_0_1px_var(--hairline)]",
              )}
            >
              “{REPLIES[k]}”
            </button>
          ))}
          {mine && (
            <button type="button" disabled={pending} onClick={() => choose(null)} className="h-11 w-full text-[12px] font-bold uppercase tracking-[0.18em] text-label2">
              Take back my reply
            </button>
          )}
        </div>
      </Sheet>
    </>
  );
}
