import type { Metadata, Viewport } from "next";
import { Inter, Shippori_Mincho } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", weight: ["400", "700"] });
// Editorial display serif (Mincho); kanji fall back to the system Mincho.
const mincho = Shippori_Mincho({ subsets: ["latin"], variable: "--font-display", display: "swap", weight: ["500", "700"] });

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

// iOS launch screens: [device width, height, pixel ratio] in CSS px.
const SPLASH: Array<[number, number, number]> = [
  [440, 956, 3],
  [430, 932, 3],
  [402, 874, 3],
  [393, 852, 3],
  [390, 844, 3],
  [375, 812, 3],
  [414, 896, 2],
  [375, 667, 2],
];

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: "37x", template: "%s · 37x" },
  description: "Get 1% better every day — how you look and how you feel.",
  applicationName: "37x",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "37x",
    statusBarStyle: "black-translucent",
    startupImage: SPLASH.map(([w, h, r]) => ({
      url: `/api/pwa/splash/${w * r}x${h * r}`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
    })),
  },
  formatDetection: { telephone: false },
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0E0D0C",
  colorScheme: "dark light",
};

// Apply the stored theme before first paint (no flash).
const themeScript = `(function(){try{var t=localStorage.getItem("theme")||"dark";document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={`${inter.variable} ${mincho.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
