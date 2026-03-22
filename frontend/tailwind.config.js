/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#202124",
        foreground: "#e8eaed",
        primary: {
          DEFAULT: "#4d9fff",
          hover: "#2c7be5",
        },
        card: "#303134",
        border: "#5f6368",
      },
      maxWidth: {
        '7xl': '80rem',
      },
    },
  },
  plugins: [],
}