/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: "#7B68EE",
          blue: "#4573D2",
        },
      },
    },
  },
  plugins: [],
};
