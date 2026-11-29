import type { Metadata } from "next";

export const dynamic = "force-static";
export const metadata: Metadata = { title: "Offline" };

/** Precached by the service worker; shown when a page can't load offline. */
export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-black px-8 text-center text-white">
      <svg width="72" height="94" viewBox="0 0 100 130" aria-hidden>
        <defs>
          <linearGradient id="off" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#7A1F12" />
            <stop offset="1" stopColor="#F97316" />
          </linearGradient>
        </defs>
        <path fill="url(#off)" d="M50 2C58 26 86 44 88 78C90 108 72 128 50 128C28 128 10 110 12 82C13 62 26 52 30 34C38 44 40 52 40 62C46 46 50 24 50 2Z" />
      </svg>
      <h1 className="display mt-8 text-title1">You&apos;re offline</h1>
      <p className="mt-2 max-w-[280px] text-body text-white/60">Your flame is safe. Reconnect and pick up where you left off.</p>
      <a href="/today" className="mt-8 flex h-12 items-center rounded-full bg-white px-6 text-body font-bold text-black">
        Try again
      </a>
    </main>
  );
}
