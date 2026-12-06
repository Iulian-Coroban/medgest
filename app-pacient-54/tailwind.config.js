module.exports = {
  content: [
    "./App.js",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./screens/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "hsl(226, 71%, 40%)",
          foreground: "hsl(210, 40%, 98%)",
        },
      },
    },
  },
  plugins: [],
}
