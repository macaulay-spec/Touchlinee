import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Premium monochrome surfaces (dark-mode-first)
        ink: "#0a0a0b", // near-black background
        "ink-2": "#111113", // raised surface
        "ink-3": "#18181b", // card surface
        graphite: "#1f1f23", // border-ish / elevated
        line: "#26262b", // hairline border
        "soft": "#8a8a93", // muted gray text
        "soft-2": "#b0b0b8", // secondary text
        cream: "#f5f5f6", // primary text
        // Accent (restrained, used sparingly) — lime
        accent: "#c6f24e",
        "accent-2": "#d8ff7a",
        live: "#ff3b30", // subtle live red
        ok: "#30d158", // restrained success green
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "Inter",
          "-apple-system",
          "system-ui",
          "sans-serif",
        ],
      },
      letterSpacing: {
        tightest: "-0.045em",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(0,0,0,0.4), 0 8px 24px -12px rgba(0,0,0,0.6)",
        lift: "0 2px 4px rgba(0,0,0,0.4), 0 16px 40px -20px rgba(0,0,0,0.7)",
        "glow-accent": "0 0 0 1px rgba(198,242,78,0.25), 0 8px 30px -10px rgba(198,242,78,0.35)",
      },
      borderRadius: {
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-dot": {
          "0%,100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.4", transform: "scale(0.82)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "pulse-dot": "pulse-dot 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
