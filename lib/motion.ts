import type { Transition, Variants } from "framer-motion";

/** Shared spring presets. Everything moves like a physical object. */
export const spring = { type: "spring", stiffness: 400, damping: 30 } as const satisfies Transition;
/** Large surfaces: sheets, pages, cards flying in. */
export const springLarge = { type: "spring", stiffness: 260, damping: 28 } as const satisfies Transition;
/** Snappy taps: buttons, reactions, tab icons. */
export const springSnappy = { type: "spring", stiffness: 600, damping: 22 } as const satisfies Transition;
/** Soft, slow settle: hero numbers, flame size. */
export const springSoft = { type: "spring", stiffness: 120, damping: 20 } as const satisfies Transition;

/** Every tappable element: scale to 0.96 on press, spring back. */
export const press = { scale: 0.96 } as const;

/** Staggered fade-up for lists on first load (30ms). */
export const listContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03 } },
};
export const listItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: spring },
};

export const motionPresets = { spring, springLarge, springSnappy, springSoft };
