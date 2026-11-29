"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { springLarge } from "@/lib/motion";

interface ToastOptions {
  message: string;
  action?: { label: string; onClick: () => void };
  duration?: number;
}
interface ToastState extends ToastOptions {
  id: number;
}

const ToastContext = createContext<(t: ToastOptions | string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

/** One toast at a time, floating above the tab bar. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback((t: ToastOptions | string) => {
    const opts = typeof t === "string" ? { message: t } : t;
    setToast({ ...opts, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), toast.duration ?? 3200);
    return () => clearTimeout(timer.current);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 z-[60] mx-auto flex max-w-app justify-center px-4"
        style={{ bottom: "calc(86px + env(safe-area-inset-bottom))" }}
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout">
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={springLarge}
              className="material hairline pointer-events-auto flex min-h-[48px] w-full items-center gap-3 rounded-[18px] py-2 pl-4 pr-2 shadow-[0_10px_40px_-8px_rgba(0,0,0,0.45)]"
            >
              <span className="flex-1 text-subhead">{toast.message}</span>
              {toast.action && (
                <button
                  className="h-9 shrink-0 rounded-full bg-fill px-4 text-subhead font-bold text-accent active:scale-95"
                  onClick={() => {
                    toast.action!.onClick();
                    setToast(null);
                  }}
                >
                  {toast.action.label}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
