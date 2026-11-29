"use client";

import { useEffect, useState } from "react";
import { Bell, Download, Share, SquarePlus } from "lucide-react";
import { Sheet } from "./ui/Sheet";
import { PillButton } from "./ui/PillButton";
import { canPromptInstall, enablePush, isIOS, isStandalone, onInstallAvailable, promptInstall } from "@/lib/install";
import { FEATURES } from "@/lib/features";

/** Install + notifications. Uses beforeinstallprompt; iOS gets the Share steps. */
export function InstallContent({ onDone }: { onDone?: () => void }) {
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [push, setPush] = useState<"idle" | "granted" | "denied" | "unsupported" | "error">("idle");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStandalone(isStandalone());
    setIos(isIOS());
    setCanInstall(canPromptInstall());
    return onInstallAvailable(() => setCanInstall(true));
  }, []);

  const pushNote =
    push === "granted"
      ? "Notifications on. We'll keep it to what matters."
      : push === "denied"
        ? "Notifications are blocked. You can allow them in your browser settings."
        : push === "unsupported"
          ? ios && !standalone
            ? "On iPhone, add the app to your Home Screen first (iOS 16.4+)."
            : "Notifications aren't available here yet."
          : push === "error"
            ? "Couldn't turn on notifications. Try again from the installed app."
            : FEATURES.CRON_JOBS
              ? "Habit reminders, Daily Proof and your Weekly Wrapped."
              : "New followers and news from your crew.";

  return (
    <div className="space-y-4">
      {!standalone && (
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-grad-brand text-white">
              <Download className="h-5 w-5" strokeWidth={2} />
            </span>
            <div className="flex-1">
              <div className="text-body font-bold">Add to Home Screen</div>
              <div className="text-subhead text-label2">Opens full-screen, like a real app.</div>
            </div>
          </div>
          {ios ? (
            <ol className="mt-4 space-y-3 text-subhead">
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-fill">
                  <Share className="h-4 w-4 text-[#2E4A7D]" />
                </span>
                Tap <b>Share</b> in the browser bar
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-fill">
                  <SquarePlus className="h-4 w-4" />
                </span>
                Choose <b>Add to Home Screen</b>
              </li>
            </ol>
          ) : canInstall ? (
            <PillButton
              className="mt-4"
              size="md"
              block
              onClick={async () => {
                if (await promptInstall()) setStandalone(true);
              }}
            >
              Install app
            </PillButton>
          ) : (
            <p className="mt-3 text-footnote text-label2">Use your browser menu → Install app / Add to Home Screen.</p>
          )}
        </div>
      )}

      <div className="card p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-grad-vital text-white">
            <Bell className="h-5 w-5" strokeWidth={2} />
          </span>
          <div className="flex-1">
            <div className="text-body font-bold">Allow notifications</div>
            <div className="text-subhead text-label2">{pushNote}</div>
          </div>
        </div>
        {push !== "granted" && (
          <PillButton
            className="mt-4"
            size="md"
            variant="secondary"
            block
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setPush(await enablePush());
              setBusy(false);
            }}
          >
            Turn on notifications
          </PillButton>
        )}
      </div>
      {onDone && (
        <PillButton block onClick={onDone} className="!mt-8">
          Let&apos;s go
        </PillButton>
      )}
    </div>
  );
}

export function InstallSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Install 37x" description="Two quick things to make it stick.">
      <InstallContent />
    </Sheet>
  );
}
