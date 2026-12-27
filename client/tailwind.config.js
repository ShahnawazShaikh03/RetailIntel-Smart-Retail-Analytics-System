/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172b4d",
        muted: "#68758a",
        canvas: "#f5f7fb",
        brand: { 50: "#eff6ff", 100: "#dbeafe", 500: "#3478f6", 600: "#2563eb", 700: "#1d4ed8" }
      },
      boxShadow: { card: "0 8px 28px rgba(27, 47, 84, 0.06)" }
    }
  },
  plugins: []
};
