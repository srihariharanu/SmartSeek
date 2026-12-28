import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#080b0f",
        panel: "#0e131a",
        line: "#202936",
      },
      boxShadow: {
        glow: "0 0 28px rgba(45, 212, 191, 0.08)",
      },
    },
  },
  plugins: [],
} satisfies Config;
