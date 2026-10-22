/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./electron/**/*.{js,ts}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Note colors — warm pastels
        note: {
          yellow: "#FFF3A3",
          lavender: "#E8D5FF",
          blue: "#C8E6FF",
          mint: "#C8F0E8",
          peach: "#FFD8C0",
          pink: "#FFD0E0",
          white: "#FFFFFF",
          gray: "#F0F0F0",
        },
        // App theme colors
        surface: {
          DEFAULT: "#1C1A2E",
          1: "#242238",
          2: "#2D2A45",
          3: "#363352",
        },
        primary: {
          DEFAULT: "#7C6AF7",
          light: "#A395FF",
          dark: "#5A4FC7",
        },
        accent: {
          DEFAULT: "#F4A261",
          light: "#F7BC87",
        },
        muted: {
          DEFAULT: "#8B8AAA",
          light: "#B0AFCC",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
        display: ["Outfit", "sans-serif"],
      },
      borderRadius: {
        note: "12px",
        card: "16px",
        xl: "20px",
        "2xl": "24px",
      },
      boxShadow: {
        note: "0 8px 32px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.12)",
        "note-hover": "0 12px 40px rgba(0,0,0,0.24), 0 4px 12px rgba(0,0,0,0.15)",
        "note-pinned": "0 16px 48px rgba(124,106,247,0.25), 0 4px 16px rgba(0,0,0,0.2)",
        glass: "0 8px 32px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.15)",
        glow: "0 0 20px rgba(124,106,247,0.4)",
      },
      animation: {
        "slide-in": "slideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        "fade-in": "fadeIn 0.2s ease-out",
        "scale-in": "scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        "spin-slow": "spin 3s linear infinite",
        "pulse-soft": "pulseSoft 2s ease-in-out infinite",
        "float": "float 3s ease-in-out infinite",
      },
      keyframes: {
        slideIn: {
          "0%": { transform: "translateY(-8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        scaleIn: {
          "0%": { transform: "scale(0.92)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};
