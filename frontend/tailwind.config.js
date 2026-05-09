/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(217 33% 17%)",
        input: "hsl(217 33% 17%)",
        ring: "hsl(224 76% 48%)",
        background: "hsl(222 47% 11%)",
        foreground: "hsl(213 31% 91%)",
        primary: {
          DEFAULT: "hsl(224 76% 48%)",
          foreground: "hsl(222 84% 95%)",
        },
        secondary: {
          DEFAULT: "hsl(222 47% 16%)",
          foreground: "hsl(213 31% 91%)",
        },
        destructive: {
          DEFAULT: "hsl(0 62% 50%)",
          foreground: "hsl(210 40% 98%)",
        },
        muted: {
          DEFAULT: "hsl(222 47% 16%)",
          foreground: "hsl(215 16% 57%)",
        },
        accent: {
          DEFAULT: "hsl(222 47% 16%)",
          foreground: "hsl(213 31% 91%)",
        },
        success: {
          DEFAULT: "hsl(142 71% 45%)",
          foreground: "hsl(144 61% 20%)",
        },
        warning: {
          DEFAULT: "hsl(38 92% 50%)",
          foreground: "hsl(48 96% 89%)",
        },
      },
      borderRadius: {
        lg: "0.5rem",
        md: "0.375rem",
        sm: "0.25rem",
      },
    },
  },
  plugins: [],
}
