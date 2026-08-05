import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Acube brand palette (derived from the logo)
        orange: {
          DEFAULT: "#F7941E",
          light: "#FBB040",
          dark: "#E07C0A",
        },
        sky: {
          DEFAULT: "#29ABE2",
          light: "#5BC2EC",
          dark: "#1B8DC0",
        },
        ink: {
          DEFAULT: "#2A3342",
          soft: "#3C4658",
        },
        muted: "#5B6472",
        canvas: "#F7F9FC",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "brand-gradient":
          "linear-gradient(135deg, #F7941E 0%, #FBB040 100%)",
        "sky-gradient":
          "linear-gradient(135deg, #1B8DC0 0%, #29ABE2 50%, #5BC2EC 100%)",
        "hero-glow":
          "radial-gradient(60% 60% at 50% 0%, rgba(41,171,226,0.12) 0%, rgba(247,148,30,0.08) 45%, rgba(255,255,255,0) 80%)",
      },
      boxShadow: {
        card: "0 10px 40px -12px rgba(42, 51, 66, 0.12)",
        "card-hover": "0 20px 50px -12px rgba(42, 51, 66, 0.22)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        blob: {
          "0%, 100%": { transform: "translate(0px, 0px) scale(1)" },
          "33%": { transform: "translate(24px, -28px) scale(1.08)" },
          "66%": { transform: "translate(-20px, 18px) scale(0.95)" },
        },
        kenburns: {
          "0%": { transform: "scale(1) translate(0, 0)" },
          "100%": { transform: "scale(1.12) translate(-1.5%, -1.5%)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.7", transform: "scale(1.06)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        float: "float 5s ease-in-out infinite",
        "float-slow": "float 8s ease-in-out infinite",
        blob: "blob 16s ease-in-out infinite",
        kenburns: "kenburns 12s ease-out forwards",
        "pulse-soft": "pulse-soft 3s ease-in-out infinite",
        shimmer: "shimmer 6s ease infinite",
      },
    },
  },
  plugins: [],
};

export default config;
