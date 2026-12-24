/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#08070A",
          900: "#0C0B09",
          800: "#131210",
          700: "#1B1A17",
          600: "#26241F",
        },
        bone: {
          50: "#F5F1E7",
          100: "#E8E4D8",
          200: "#C9C4B4",
          300: "#A39E90",
          400: "#7D786B",
        },
        gold: {
          DEFAULT: "#FED130",
          soft: "rgba(254, 209, 48, 0.14)",
          line: "rgba(254, 209, 48, 0.35)",
        },
        signal: {
          green: "#4ADE80",
          coral: "#F87171",
        },
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        mono: ["JetBrains Mono", "monospace"],
        sans: ["Geist", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        "wide-ish": "0.02em",
        wider: "0.08em",
        widest: "0.12em",
      },
    },
  },
  plugins: [],
};
