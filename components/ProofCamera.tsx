"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Camera, RefreshCw } from "lucide-react";
import { Sheet } from "./ui/Sheet";
import { PillButton } from "./ui/PillButton";
import { Toggle } from "./ui/GroupedList";
import { useToast } from "./ui/Toast";
import { HabitIcon } from "./HabitIcon";
import { attachProof } from "@/actions/checkins";
import { compressImage, uploadToCloudinary } from "@/lib/image";
import { cn } from "@/lib/utils";
import type { HabitView } from "@/lib/types";

const WINDOW_MS = 2 * 60 * 1000;

function useRemaining(expiresAt: string) {
  const [ms, setMs] = useState(() => Math.max(0, Date.parse(expiresAt) - Date.now()));
  useEffect(() => {
    const t = setInterval(() => setMs(Math.max(0, Date.parse(expiresAt) - Date.now())), 250);
    return () => clearInterval(t);
  }, [expiresAt]);
  return ms;
}

function CountdownRing({ ms }: { ms: number }) {
  const size = 64;
  const r = 28;
  const v = ms / WINDOW_MS;
  const s = Math.ceil(ms / 1000);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={32} cy={32} r={r} fill="none" stroke="var(--fill)" strokeWidth={5} />
        <motion.circle
          cx={32}
          cy={32}
          r={r}
          fill="none"
          stroke="#D94A6A"
          strokeWidth={5}
          strokeLinecap="round"
          animate={{ pathLength: v }}
          transition={{ duration: 0.25, ease: "linear" }}
        />
      </svg>
      <span className="tabular absolute inset-0 flex items-center justify-center text-subhead font-bold">
        {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
      </span>
    </div>
  );
}

/** Daily Proof: 2-minute window, one honest photo, no filters. */
export function ProofCamera({
  open,
  onOpenChange,
  expiresAt,
  habits,
  onDone,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  expiresAt: string;
  habits: HabitView[];
  onDone: () => void;
}) {
  const toast = useToast();
  const ms = useRemaining(expiresAt);
  const input = useRef<HTMLInputElement>(null);
  const [habitId, setHabitId] = useState(habits[0]?.id ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [share, setShare] = useState(false); // photos default to private
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const submit = async () => {
    if (!file || !habitId) return;
    setBusy(true);
    try {
      const blob = await compressImage(file);
      const url = await uploadToCloudinary(blob);
      const res = await attachProof({ habitId, photoUrl: url, caption, share });
      if (!res.ok) throw new Error(res.error);
      toast("Proven. That's a real vote.");
      onOpenChange(false);
      onDone();
    } catch (e) {
      toast((e as Error).message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const closed = ms <= 0 && !busy;

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Prove it." description="One photo of a habit, right now. No filters.">
      <div className="flex items-center justify-between pb-4">
        <div className="text-subhead text-label2">{closed ? "This window closed. A new one comes tomorrow." : "Time left"}</div>
        <CountdownRing ms={ms} />
      </div>

      <div className="no-scrollbar -mx-margin flex gap-2 overflow-x-auto px-margin pb-4">
        {habits.map((h) => (
          <button
            key={h.id}
            onClick={() => setHabitId(h.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-footnote font-bold transition-colors",
              habitId === h.id ? "bg-label text-bg" : "bg-fill text-label",
            )}
          >
            <HabitIcon icon={h.icon} track={h.track} size={26} />
            {h.title}
          </button>
        ))}
      </div>

      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button
        onClick={() => input.current?.click()}
        disabled={closed}
        className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-card bg-fill disabled:opacity-40"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Your proof photo" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-label2">
            <Camera className="h-10 w-10" strokeWidth={1.5} />
            <span className="text-subhead font-bold">Open camera</span>
          </span>
        )}
        {preview && (
          <span className="material absolute bottom-3 right-3 flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote font-bold">
            <RefreshCw className="h-3.5 w-3.5" /> Retake
          </span>
        )}
      </button>

      <input
        value={caption}
        onChange={(e) => setCaption(e.target.value.slice(0, 120))}
        placeholder="One line, if you want"
        maxLength={120}
        className="mt-4 h-12 w-full bg-transparent px-0 text-[17px] outline-none shadow-[inset_0_-1px_0_var(--hairline)] transition-shadow placeholder:text-label3 focus:shadow-[inset_0_-2px_0_rgb(var(--accent))]"
      />
      <div className="mt-4 flex items-center justify-between">
        <div>
          <div className="text-body">Share to feed</div>
          <div className="text-footnote text-label2">{share ? "Visible to others" : "Only you can see this"}</div>
        </div>
        <Toggle checked={share} onChange={setShare} label="Share to feed" />
      </div>
      <PillButton className="mt-6" block loading={busy} disabled={!file || closed} onClick={submit}>
        Post proof
      </PillButton>
    </Sheet>
  );
}
