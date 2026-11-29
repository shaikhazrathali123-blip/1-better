"use client";

import { useState } from "react";
import { Share } from "lucide-react";
import { PillButton } from "./ui/PillButton";
import { useToast } from "./ui/Toast";

/** One-tap share of a generated image via the Web Share API; falls back to download. */
export function ShareButton({ url, filename, label = "Share", text }: { url: string; filename: string; label?: string; text?: string }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const share = async () => {
    setBusy(true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const file = new File([blob], filename, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "37x", text });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        toast("Saved. Post it anywhere.");
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") toast("Couldn't make the image. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <PillButton variant="secondary" size="md" loading={busy} onClick={share}>
      <Share className="h-4 w-4" strokeWidth={2.25} />
      {label}
    </PillButton>
  );
}
