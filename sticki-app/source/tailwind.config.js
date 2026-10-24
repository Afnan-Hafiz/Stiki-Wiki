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
        // Sticky Note paper colors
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
        // Bold Yellow & Black Application Palette
        primary: {
          DEFAULT: "#FFE500", // Sticky Yellow
          hover: "#F2D900",
          light: "#FFF04D",
          dark: "#D4BE00",
          contrast: "#000000",
        },
        surface: {
          DEFAULT: "#0A0A0A", // Deep Obsidian Black
          1: "#121212",       // Panel Black
          2: "#181818",       // Card Black
          3: "#222222",       // Elevated
          border: "#27272A",   // Zinc-800 crisp border
        },
        accent: {
          DEFAULT: "#FFE500",
          light: "#FFF04D",
        },
        muted: {
          DEFAULT: "#71717A",
          light: "#A1A1AA",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
        display: ["Outfit", "Inter", "sans-serif"],
      },
      borderRadius: {
        note: "8px",
        card: "12px",
        xl: "14px",
        "2xl": "16px",
      },
      boxShadow: {
        note: "0 10px 25px rgba(0,0,0,0.22), 0 2px 6px rgba(0,0,0,0.12)",
        "note-hover": "0 14px 32px rgba(0,0,0,0.3), 0 4px 10px rgba(0,0,0,0.15)",
        "note-pinned": "0 0 0 2px #FFE500, 0 12px 32px rgba(0,0,0,0.4)",
        card: "0 4px 20px rgba(0,0,0,0.6)",
        subtle: "0 1px 3px rgba(0,0,0,0.3)",
      },
    },
  },
  plugins: [],
};
