import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: "#07070A",
          900: "#0B0B0F",
          850: "#111118",
          800: "#16161F",
          700: "#1F1F2B",
          600: "#2B2B3A",
        },
        gold: {
          50: "#FDF9EA",
          100: "#FAF0C8",
          200: "#F4DF8E",
          300: "#EDC954",
          400: "#E2BC42",
          500: "#D4AF37",
          600: "#B59024",
          700: "#8F6F19",
          800: "#6B5212",
          900: "#4A380C",
        },
      },
      fontFamily: {
        display: ["var(--font-cinzel)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      boxShadow: {
        gold: "0 0 28px -6px rgba(212, 175, 55, 0.35)",
        "gold-sm": "0 0 14px -4px rgba(212, 175, 55, 0.25)",
        card: "0 12px 36px -12px rgba(0, 0, 0, 0.65)",
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(135deg, #F3D37A 0%, #D4AF37 50%, #9E7B1C 100%)",
        "obsidian-radial": "radial-gradient(ellipse at top, rgba(212,175,55,0.12), transparent 60%)",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "fade-in": "fadeIn 0.25s ease-out forwards",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
