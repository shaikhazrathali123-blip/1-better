import type { Config } from "tailwindcss";

/**
 * 37x design tokens.
 * Colours resolve to CSS variables (see app/globals.css) so light/dark
 * switch without any `dark:` variants in components.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        surface2: "rgb(var(--surface2) / <alpha-value>)",
        label: "rgb(var(--label) / <alpha-value>)",
        label2: "var(--label2)",
        label3: "var(--label3)",
        separator: "var(--separator)",
        fill: "var(--fill)",
        glow: { from: "#D94A6A", to: "#F0A58F" },
        vital: { from: "#7FA650", to: "#2F8A7A" },
        brand: { from: "#E2412B", to: "#B7282E", core: "#E8B04B" },
        accent: "rgb(var(--accent) / <alpha-value>)",
        kin: "rgb(var(--gold) / <alpha-value>)",
        shu: "#E2412B",
        beni: "#B7282E",
        ai: "#2E4A7D",
        matcha: "#7FA650",
        sakura: "#F0A58F",
      },
      fontFamily: {
        display: ["var(--font-display)", "Hiragino Mincho ProN", "Yu Mincho", "serif"],
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "var(--font-inter)",
          "Inter",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      // Type scale: [size, { lineHeight, letterSpacing }]
      fontSize: {
        hero: ["88px", { lineHeight: "1", letterSpacing: "-0.04em" }],
        "hero-sm": ["64px", { lineHeight: "1", letterSpacing: "-0.035em" }],
        "large-title": ["40px", { lineHeight: "44px", letterSpacing: "-0.015em" }],
        title1: ["28px", { lineHeight: "34px", letterSpacing: "-0.015em" }],
        title2: ["22px", { lineHeight: "28px", letterSpacing: "-0.01em" }],
        title3: ["20px", { lineHeight: "25px", letterSpacing: "-0.01em" }],
        body: ["17px", { lineHeight: "1.35", letterSpacing: "-0.01em" }],
        subhead: ["15px", { lineHeight: "1.35", letterSpacing: "-0.005em" }],
        footnote: ["13px", { lineHeight: "1.35" }],
        caption: ["12px", { lineHeight: "1.3" }],
      },
      borderRadius: {
        card: "18px",
        sheet: "24px",
      },
      spacing: {
        // 8pt grid helpers on top of Tailwind's 4px scale
        margin: "20px",
        gap: "16px",
        tabbar: "calc(84px + env(safe-area-inset-bottom))",
      },
      maxWidth: {
        app: "480px",
      },
      backgroundImage: {
        "grad-glow": "linear-gradient(135deg, #D94A6A 0%, #F0A58F 100%)",
        "grad-vital": "linear-gradient(135deg, #7FA650 0%, #2F8A7A 100%)",
        "grad-brand": "linear-gradient(135deg, #E2412B 0%, #B7282E 100%)",
        "grad-sunrise": "linear-gradient(120deg, #B7282E 0%, #E2412B 45%, #E8B04B 100%)",
        "grad-kin": "linear-gradient(120deg, #F3D9A0 0%, #E8B04B 45%, #B97C2A 100%)",
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
