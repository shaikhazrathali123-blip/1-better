"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import { Flame } from "@/components/Flame";
import { GoogleMark } from "@/components/GoogleMark";
import { PillButton } from "@/components/ui/PillButton";
import { dismissInvite, joinCrew } from "@/actions/community";
import { springLarge } from "@/lib/motion";

type State = "invalid" | "signed-out" | "onboarding" | "member" | "ready";

const rise = (i: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { ...springLarge, delay: 0.1 + i * 0.08 },
});

export function JoinView({
  state,
  code,
  crew,
}: {
  state: State;
  code: string;
  crew?: { id: string; name: string; size: number; full: boolean; inviter: string };
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Signed in and onboarded: the remembered invite has done its job.
  useEffect(() => {
    if (state === "ready" || state === "member" || state === "invalid") void dismissInvite().catch(() => {});
  }, [state]);

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#0E0D0C] px-7 text-[#F4EFE6] [color-scheme:dark]">
      <div aria-hidden className="pointer-events-none absolute -right-24 top-[14%] h-[380px] w-[380px] rounded-full opacity-45 blur-[90px]" style={{ background: "radial-gradient(closest-side, #E2412B, #B7282E 60%, transparent)" }} />

      <div className="pt-safe relative mx-auto flex w-full max-w-app flex-1 flex-col justify-center">
        <motion.div {...rise(1)}>
          <Flame size={72} />
        </motion.div>

        {state === "invalid" || !crew ? (
          <>
            <motion.h1 {...rise(2)} className="display mt-8 text-[40px] leading-[1.05]">This invite has expired.</motion.h1>
            <motion.p {...rise(3)} className="mt-4 text-[15px] text-[#F4EFE6]/65">Ask your friend for a fresh link.</motion.p>
            <motion.div {...rise(4)} className="mt-10">
              <Link href="/login" className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#F4EFE6]/70">Go to 37x →</Link>
            </motion.div>
          </>
        ) : (
          <>
            <motion.div {...rise(2)} className="mt-8 text-[10px] font-bold uppercase tracking-[0.3em] text-[#F4EFE6]/55">
              {crew.inviter} invited you
            </motion.div>
            <motion.h1 {...rise(3)} className="display mt-3 text-[44px] leading-[1.02]">Join {crew.name}</motion.h1>
            <motion.p {...rise(4)} className="mt-4 max-w-[320px] text-[15px] leading-relaxed text-[#F4EFE6]/70">
              A crew shares one streak. It only grows on days everyone shows up, and one short day is forgiven.
            </motion.p>
            <motion.div {...rise(5)} className="mt-5 flex items-center gap-2 text-[12px] uppercase tracking-[0.2em] text-[#F4EFE6]/55">
              <Users className="h-4 w-4" strokeWidth={1.75} /> {crew.size} of 8 · {crew.full ? "full" : `${8 - crew.size} spots left`}
            </motion.div>

            <motion.div {...rise(6)} className="mt-10 space-y-3">
              {error && <p className="text-[14px] text-[#F0A58F]">{error}</p>}
              {state === "signed-out" && (
                // Sets the invite cookie, then signs in with Google.
                <a
                  href={`/api/invite/${code}`}
                  className="flex h-14 w-full items-center justify-center gap-3 rounded-[16px] bg-[#F4EFE6] text-[13px] font-bold uppercase tracking-[0.2em] text-[#1A1714] active:scale-[0.98]"
                >
                  <GoogleMark size={20} /> Continue with Google
                </a>
              )}
              {state === "onboarding" && (
                <a
                  href={`/api/invite/${code}`}
                  className="flex h-14 w-full items-center justify-center rounded-[16px] bg-grad-brand text-[13px] font-bold uppercase tracking-[0.2em] text-[#FBF0E6]"
                >
                  Finish setting up, then join
                </a>
              )}
              {state === "member" && (
                <PillButton block onClick={() => router.push(`/crew/${crew.id}`)}>
                  Open your crew
                </PillButton>
              )}
              {state === "ready" && (
                <>
                  <PillButton
                    block
                    loading={pending}
                    disabled={crew.full}
                    onClick={() =>
                      start(async () => {
                        const r = await joinCrew({ code });
                        if (!r.ok) return setError(r.error);
                        router.push(`/crew/${r.id}`);
                      })
                    }
                  >
                    {crew.full ? "This crew is full" : "Join the crew"}
                  </PillButton>
                  <PillButton block variant="ghost" size="md" disabled={pending} onClick={() => router.push("/today")}>
                    Not now
                  </PillButton>
                </>
              )}
            </motion.div>
          </>
        )}
      </div>
    </main>
  );
}
