"use client";

import { createContext, useContext, useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { ToastProvider } from "./ui/Toast";
import { captureInstallPrompt } from "@/lib/install";

export interface ViewerContext {
  id: string;
  name: string;
  picture: string | null;
  soundOn: boolean;
  theme: "system" | "dark" | "light";
  timezone: string;
}

const Ctx = createContext<ViewerContext | null>(null);
export const useViewer = () => useContext(Ctx);

export function applyTheme(theme: "system" | "dark" | "light") {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    /* private mode */
  }
}

/** Client providers for the signed-in app shell. */
export function AppProviders({ viewer, children }: { viewer: ViewerContext; children: React.ReactNode }) {
  useEffect(() => applyTheme(viewer.theme), [viewer.theme]);
  useEffect(() => captureInstallPrompt(), []);
  return (
    <Ctx.Provider value={viewer}>
      <MotionConfig reducedMotion="user">
        <ToastProvider>{children}</ToastProvider>
      </MotionConfig>
    </Ctx.Provider>
  );
}
