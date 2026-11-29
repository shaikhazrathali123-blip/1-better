"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Flame as FlameIcon, Link2, Share } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { ProgressRing } from "@/components/ProgressRing";
import { PillButton } from "@/components/ui/PillButton";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { createCrew } from "@/actions/community";
import { listItem } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { CrewMemberView, CrewSummary } from "@/lib/types";

/** Numbered editorial kicker: "01 — CREWS ———". */
export function SectionKicker({ index, label, right }: { index: string; label: string; right?: React.ReactNode }) {
  return (
    <h2 className="mb-3 mt-9 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-label2 first:mt-0">
      <span className="display text-[13px] tracking-normal text-accent">{index}</span>
      <span>{label}</span>
      <span className="h-px flex-1 bg-separator" />
      {right}
    </h2>
  );
}

/** Overlapping avatars with a tick on everyone who voted today. */
export function MemberStack({ members, size = 30 }: { members: CrewMemberView[]; size?: number }) {
  return (
    <div className="flex items-center">
      {members.map((m, i) => (
        <span key={m.id} className="relative rounded-full bg-surface p-[2px]" style={{ marginLeft: i ? -size * 0.3 : 0, zIndex: members.length - i }}>
          <span className={cn("block rounded-full", !m.doneToday && "opacity-45 grayscale")}>
            <Avatar name={m.name} picture={m.picture} size={size} />
          </span>
          {m.doneToday && (
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-matcha text-white">
              <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

export function crewStatusLine(c: CrewSummary): string {
  const total = c.members.length;
  if (total < 3) return `Invite ${3 - total} more to start your crew streak`;
  if (c.doneToday === total) return "Everyone showed up today 🔥";
  const left = total - c.doneToday;
  const me = c.members.find((m) => m.isMe);
  if (left === 1 && me && !me.doneToday) return "You're the last one. Even 2 minutes counts.";
  if (c.embers) return "One short day. The crew carries it. Don't miss twice.";
  return `${c.doneToday} of ${total} showed up`;
}

export function CrewCard({ crew }: { crew: CrewSummary }) {
  const total = crew.members.length;
  const all = total > 0 && crew.doneToday === total;
  return (
    <motion.div variants={listItem}>
      <Link href={`/crew/${crew.id}`} className="card flex items-center gap-4 p-4 transition-transform active:scale-[0.985]">
        <ProgressRing value={total ? crew.doneToday / total : 0} size={68} stroke={3} complete={all}>
          <div className="flex flex-col items-center leading-none">
            <span className="display tabular text-[20px]">{crew.streak}</span>
            <FlameIcon className={cn("mt-0.5 h-3 w-3", crew.streak ? "text-accent" : "text-label3")} strokeWidth={2.5} />
          </div>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <div className="display truncate text-[19px] leading-tight">{crew.name}</div>
          <div className="mt-0.5 truncate text-footnote text-label2">{crewStatusLine(crew)}</div>
          <div className="mt-2">
            <MemberStack members={crew.members} size={24} />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function inviteUrl(code: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : (process.env.NEXT_PUBLIC_APP_URL ?? "");
  return `${origin}/join/${code}`;
}

/** Share the invite link (Web Share API), or copy it. */
export function InviteButton({ code, crewName, variant = "primary" }: { code: string; crewName: string; variant?: "primary" | "secondary" }) {
  const toast = useToast();
  const share = async () => {
    const url = inviteUrl(code);
    try {
      if (navigator.share) {
        await navigator.share({ title: `Join ${crewName} on 37x`, text: `Be in my crew on 37x. We keep a streak together.`, url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("Invite link copied.");
    } catch {
      toast(url);
    }
  };
  return (
    <PillButton block size="md" variant={variant} onClick={share}>
      {variant === "primary" ? <Share className="h-4 w-4" strokeWidth={2.25} /> : <Link2 className="h-4 w-4" strokeWidth={2.25} />}
      Invite to crew
    </PillButton>
  );
}

const inputCls =
  "h-12 w-full bg-transparent px-0 text-[17px] outline-none shadow-[inset_0_-1px_0_var(--hairline)] transition-shadow placeholder:text-label3 focus:shadow-[inset_0_-2px_0_rgb(var(--accent))]";

export function CreateCrewSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [name, setName] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Start a crew"
      description="3 to 8 people who show up for each other. You share one streak: it only grows on days everyone votes."
    >
      <div className="mb-1.5 text-footnote font-bold uppercase text-label2">Crew name</div>
      <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Morning people" className={inputCls} enterKeyHint="done" />
      <ul className="mt-6 space-y-2 text-subhead text-label2">
        <li>· Everyone sees who voted today. Nobody sees what you posted unless you share it.</li>
        <li>· One short day is forgiven. Two in a row resets the crew streak.</li>
        <li>· You can leave any time.</li>
      </ul>
      <PillButton
        className="mt-7"
        block
        loading={pending}
        disabled={name.trim().length < 2}
        onClick={() =>
          start(async () => {
            const r = await createCrew({ name });
            if (!r.ok) return toast(r.error);
            onOpenChange(false);
            setName("");
            router.push(`/crew/${r.id}`);
          })
        }
      >
        Create crew
      </PillButton>
    </Sheet>
  );
}
