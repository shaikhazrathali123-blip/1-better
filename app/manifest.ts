import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/today",
    name: "37x",
    short_name: "37x",
    description: "Get 1% better every day — how you look and how you feel.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    theme_color: "#0E0D0C",
    background_color: "#0E0D0C",
    categories: ["health", "lifestyle", "social"],
    icons: [
      { src: "/api/pwa/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/api/pwa/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/api/pwa/icon/maskable-192", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/api/pwa/icon/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
