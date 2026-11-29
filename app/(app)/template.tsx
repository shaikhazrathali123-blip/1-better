"use client";

import { motion } from "framer-motion";
import { springLarge } from "@/lib/motion";

/** Page enter: a soft rise + fade on every navigation (transform/opacity only). */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={springLarge}>
      {children}
    </motion.div>
  );
}
