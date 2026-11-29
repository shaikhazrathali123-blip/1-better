"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Flame } from "./Flame";
import { IdentityCard, type IdentityCardProps } from "./IdentityCard";
import { NumberRoll } from "./ui/NumberRoll";
import { PillButton } from "./ui/PillButton";
import { springLarge, springSoft } from "@/lib/motion";
import { playChime } from "@/lib/sound";

export interface Milestone {
  days: number | null; // 7 / 30 / 100 streak, or null for a level-up
  title: string;
  subtitle: string;
  card: IdentityCardProps;
}

const PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 120 + (i % 3) * 50;
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 40, s: 4 + (i % 4) * 2, d: (i % 5) * 0.03 };
});

/**
 * Rare = special. Background blurs, the flame rises and bursts into soft
 * light, the Identity Card flips in 3D, the number rolls up.
 */
export function MilestoneOverlay({
  milestone,
  onClose,
  sound,
}: {
  milestone: Milestone | null;
  onClose: () => void;
  sound?: boolean;
}) {
  const [stage, setStage] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!milestone) return setStage(0);
    if (sound) playChime();
    setStage(1);
    const t1 = setTimeout(() => setStage(2), 1100);
    return () => clearTimeout(t1);
  }, [milestone, sound]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {milestone && (
        <motion.div
          key="milestone"
          role="dialog"
          aria-modal
          aria-label={milestone.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-black/60 px-8 text-white backdrop-blur-2xl"
          onClick={() => stage === 2 && onClose()}
        >
          {/* Flame rises then bursts */}
          <AnimatePresence>
            {stage === 1 && (
              <motion.div
                key="flame"
                className="absolute"
                initial={{ y: 220, scale: 0.6, opacity: 0 }}
                animate={{ y: -20, scale: 1.1, opacity: 1 }}
                exit={{ scale: 1.8, opacity: 0, transition: { duration: 0.4 } }}
                transition={springSoft}
              >
                <Flame size={150} tier={milestone.days && milestone.days >= 100 ? "blue" : milestone.days && milestone.days >= 30 ? "gold" : "ember"} />
              </motion.div>
            )}
          </AnimatePresence>
          {stage === 2 &&
            PARTICLES.map((p, i) => (
              <motion.span
                key={i}
                className="absolute left-1/2 top-[42%] rounded-full"
                style={{ width: p.s, height: p.s, background: "#F3D9A0", boxShadow: "0 0 12px 2px #D9A13B" }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.4 }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: p.d }}
              />
            ))}

          {stage === 2 && (
            <div className="relative flex w-full max-w-[300px] flex-col items-center text-center">
              <motion.div
                className="w-[220px]"
                initial={{ rotateY: 180, scale: 0.7, opacity: 0 }}
                animate={{ rotateY: 0, scale: 1, opacity: 1 }}
                transition={{ ...springLarge, stiffness: 140, damping: 18 }}
                style={{ transformPerspective: 1000 }}
              >
                <IdentityCard {...milestone.card} interactive={false} />
              </motion.div>
              {milestone.days && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springLarge, delay: 0.3 }} className="mt-6 text-hero-sm font-bold">
                  <NumberRoll value={milestone.days} />
                </motion.div>
              )}
              <motion.h2 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springLarge, delay: 0.4 }} className="mt-2 text-title2 font-bold">
                {milestone.title}
              </motion.h2>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }} className="mt-2 text-subhead text-white/70">
                {milestone.subtitle}
              </motion.p>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-8 w-full">
                <PillButton variant="white" block onClick={onClose}>
                  Keep going
                </PillButton>
              </motion.div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
