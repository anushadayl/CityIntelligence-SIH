/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0B0C0E",
        panel: "#141618",
        panelRaised: "#191C1F",
        border: "#26292D",
        borderLight: "#32363B",
        ink: "#EEEAE1",
        muted: "#9A9691",
        dim: "#66625D",
        amber: "#E8933D",
        green: "#5FAE72",
        red: "#D0614F",
      },
      fontFamily: {
        mono: ["'IBM Plex Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
        sans: ["'IBM Plex Sans'", "-apple-system", "Segoe UI", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "3px",
      },
    },
  },
  plugins: [],
};
