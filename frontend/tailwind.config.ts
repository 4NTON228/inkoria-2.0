// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "ink-deep": "#1A1F5E",
        "ink-purple": "#6B21A8",
        "ink-fuchsia": "#C026D3",
        "ink-red": "#DC2626",
        "ink-gold": "#F59E0B",
        "ink-emerald": "#10B981",
      },
      fontFamily: {
        display: ["Playfair Display", "serif"],
        body: ["DM Sans", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
        chat: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
