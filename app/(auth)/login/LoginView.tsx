"use client";

import { motion } from "framer-motion";
import { Flame } from "@/components/Flame";
import { GoogleMark } from "@/components/GoogleMark";
import { springLarge, press } from "@/lib/motion";

const rise = (i: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { ...springLarge, delay: 0.15 + i * 0.1 },
});

/** A fashion-house cover: sumi ink, a gold ensō, one vermilion action. */
export function LoginView({ error }: { error: string | null }) {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#0E0D0C] px-7 text-[#F4EFE6] [color-scheme:dark]">
      {/* Atmosphere: a low vermilion sun and an indigo night */}
      <div aria-hidden className="pointer-events-none absolute -right-24 top-[18%] h-[420px] w-[420px] rounded-full opacity-50 blur-[90px]" style={{ background: "radial-gradient(closest-side, #E2412B, #B7282E 60%, transparent)" }} />
      <div aria-hidden className="pointer-events-none absolute -left-32 bottom-[-10%] h-[380px] w-[380px] rounded-full opacity-40 blur-[100px]" style={{ background: "radial-gradient(closest-side, #2E4A7D, transparent)" }} />

      {/* Masthead */}
      <motion.div {...rise(0)} className="pt-safe relative mt-6 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.3em] text-[#F4EFE6]/55">
        <span>Vol. 01</span>
        <span className="h-px flex-1 mx-4 bg-[#F4EFE6]/15" />
        <span>The daily ritual</span>
      </motion.div>


      <div className="relative flex flex-1 flex-col justify-center">
        {/* Ensō with the flame */}
        <motion.div {...rise(1)} className="relative mb-12 flex h-[230px] w-[230px] items-center justify-center self-start">
          <svg viewBox="0 0 230 230" className="absolute inset-0" aria-hidden>
            <defs>
              <linearGradient id="enso" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#F3D9A0" />
                <stop offset="0.5" stopColor="#E8B04B" />
                <stop offset="1" stopColor="#B97C2A" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            <motion.circle
              cx="115"
              cy="115"
              r="104"
              fill="none"
              stroke="url(#enso)"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0, rotate: -100 }}
              animate={{ pathLength: 0.92, rotate: -100 }}
              transition={{ duration: 1.8, ease: [0.65, 0, 0.35, 1], delay: 0.3 }}
              style={{ transformOrigin: "115px 115px" }}
            />
          </svg>
          <Flame size={104} />
        </motion.div>

        <motion.div {...rise(2)} className="eyebrow !text-[#F4EFE6]/55">Members only · Daily ritual</motion.div>
        <motion.h1 {...rise(2)} className="display mt-3 text-[64px] leading-[0.95] tracking-[-0.02em]">
          1% <span className="text-grad-kin">Club</span>
        </motion.h1>
        <motion.p {...rise(3)} className="mt-5 max-w-[290px] text-[15px] leading-relaxed text-[#F4EFE6]/60">
          Get 1% better every day — how you look and how you feel.
        </motion.p>
      </div>

      <motion.div {...rise(4)} className="relative pb-[calc(28px+env(safe-area-inset-bottom))]">
        {error && (
          <p role="alert" className="mb-4 border-l-2 border-[#E2412B] bg-[#F4EFE6]/[0.05] px-4 py-3 text-subhead text-[#F4EFE6]/85">
            {error}
          </p>
        )}
        {/* Plain <a>: a route handler that redirects to Google. */}
        <motion.a
          href="/api/auth/google"
          whileTap={press}
          className="flex h-14 w-full items-center justify-center gap-3 rounded-[16px] bg-[#F4EFE6] text-[15px] font-bold text-[#1A1714] shadow-[0_20px_40px_-20px_rgba(244,239,230,0.45)]"
        >
          <GoogleMark />
          Continue with Google
        </motion.a>
        <div className="mt-5 flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-[#F4EFE6]/35">
          <span>Name · email · photo only</span>
          <span>1% a day</span>
        </div>
      </motion.div>
    </main>
  );
}
