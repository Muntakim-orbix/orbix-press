/** @type {import('tailwindcss').Config} */

/*
 * CetakPro design foundation
 * --------------------------------------------------------------
 * The whole UI is built on Tailwind's default palette names, so the
 * system palette is re-tuned here instead of rewriting thousands of
 * class names. Every scale resolves to a CSS variable defined in
 * globals.css with a light and a dark value (like iOS dynamic system
 * colours), so the same class adapts to the active appearance:
 *   - `slate` becomes a neutral, Apple-style graphite scale
 *     (no blue cast; 500+ pass WCAG AA on white for body copy).
 *   - `blue` becomes a single, confident system accent.
 *   - `emerald`, `amber`, `rose`, `purple`, `indigo` are aligned to
 *     calmer system tints so status colours read as one family.
 *   - Weights are softened one step (extrabold → bold, bold → semibold)
 *     for SF-style hierarchy that relies on size, not heaviness.
 */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Inter"',
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          "sans-serif",
        ],
        mono: [
          '"SF Mono"',
          "ui-monospace",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      fontWeight: {
        extrabold: "700",
        bold: "600",
      },
      letterSpacing: {
        tighter: "-0.035em",
        tight: "-0.022em",
        wide: "0.01em",
        wider: "0.05em",
        widest: "0.08em",
      },
      colors: {
        slate: {
          50: "rgb(var(--slate-50) / <alpha-value>)",
          100: "rgb(var(--slate-100) / <alpha-value>)",
          200: "rgb(var(--slate-200) / <alpha-value>)",
          300: "rgb(var(--slate-300) / <alpha-value>)",
          400: "rgb(var(--slate-400) / <alpha-value>)",
          500: "rgb(var(--slate-500) / <alpha-value>)",
          600: "rgb(var(--slate-600) / <alpha-value>)",
          700: "rgb(var(--slate-700) / <alpha-value>)",
          800: "rgb(var(--slate-800) / <alpha-value>)",
          900: "rgb(var(--slate-900) / <alpha-value>)",
          950: "rgb(var(--slate-950) / <alpha-value>)",
        },
        blue: {
          50: "rgb(var(--blue-50) / <alpha-value>)",
          100: "rgb(var(--blue-100) / <alpha-value>)",
          200: "rgb(var(--blue-200) / <alpha-value>)",
          300: "rgb(var(--blue-300) / <alpha-value>)",
          400: "rgb(var(--blue-400) / <alpha-value>)",
          500: "rgb(var(--blue-500) / <alpha-value>)",
          600: "rgb(var(--blue-600) / <alpha-value>)",
          700: "rgb(var(--blue-700) / <alpha-value>)",
          800: "rgb(var(--blue-800) / <alpha-value>)",
          900: "rgb(var(--blue-900) / <alpha-value>)",
          950: "rgb(var(--blue-950) / <alpha-value>)",
        },
        indigo: {
          50: "rgb(var(--indigo-50) / <alpha-value>)",
          100: "rgb(var(--indigo-100) / <alpha-value>)",
          200: "rgb(var(--indigo-200) / <alpha-value>)",
          300: "rgb(var(--indigo-300) / <alpha-value>)",
          400: "rgb(var(--indigo-400) / <alpha-value>)",
          500: "rgb(var(--indigo-500) / <alpha-value>)",
          600: "rgb(var(--indigo-600) / <alpha-value>)",
          700: "rgb(var(--indigo-700) / <alpha-value>)",
          800: "rgb(var(--indigo-800) / <alpha-value>)",
          900: "rgb(var(--indigo-900) / <alpha-value>)",
          950: "rgb(var(--indigo-950) / <alpha-value>)",
        },
        purple: {
          50: "rgb(var(--purple-50) / <alpha-value>)",
          100: "rgb(var(--purple-100) / <alpha-value>)",
          200: "rgb(var(--purple-200) / <alpha-value>)",
          300: "rgb(var(--purple-300) / <alpha-value>)",
          400: "rgb(var(--purple-400) / <alpha-value>)",
          500: "rgb(var(--purple-500) / <alpha-value>)",
          600: "rgb(var(--purple-600) / <alpha-value>)",
          700: "rgb(var(--purple-700) / <alpha-value>)",
          800: "rgb(var(--purple-800) / <alpha-value>)",
          900: "rgb(var(--purple-900) / <alpha-value>)",
          950: "rgb(var(--purple-950) / <alpha-value>)",
        },
        emerald: {
          50: "rgb(var(--emerald-50) / <alpha-value>)",
          100: "rgb(var(--emerald-100) / <alpha-value>)",
          200: "rgb(var(--emerald-200) / <alpha-value>)",
          300: "rgb(var(--emerald-300) / <alpha-value>)",
          400: "rgb(var(--emerald-400) / <alpha-value>)",
          500: "rgb(var(--emerald-500) / <alpha-value>)",
          600: "rgb(var(--emerald-600) / <alpha-value>)",
          700: "rgb(var(--emerald-700) / <alpha-value>)",
          800: "rgb(var(--emerald-800) / <alpha-value>)",
          900: "rgb(var(--emerald-900) / <alpha-value>)",
          950: "rgb(var(--emerald-950) / <alpha-value>)",
        },
        amber: {
          50: "rgb(var(--amber-50) / <alpha-value>)",
          100: "rgb(var(--amber-100) / <alpha-value>)",
          200: "rgb(var(--amber-200) / <alpha-value>)",
          300: "rgb(var(--amber-300) / <alpha-value>)",
          400: "rgb(var(--amber-400) / <alpha-value>)",
          500: "rgb(var(--amber-500) / <alpha-value>)",
          600: "rgb(var(--amber-600) / <alpha-value>)",
          700: "rgb(var(--amber-700) / <alpha-value>)",
          800: "rgb(var(--amber-800) / <alpha-value>)",
          900: "rgb(var(--amber-900) / <alpha-value>)",
          950: "rgb(var(--amber-950) / <alpha-value>)",
        },
        rose: {
          50: "rgb(var(--rose-50) / <alpha-value>)",
          100: "rgb(var(--rose-100) / <alpha-value>)",
          200: "rgb(var(--rose-200) / <alpha-value>)",
          300: "rgb(var(--rose-300) / <alpha-value>)",
          400: "rgb(var(--rose-400) / <alpha-value>)",
          500: "rgb(var(--rose-500) / <alpha-value>)",
          600: "rgb(var(--rose-600) / <alpha-value>)",
          700: "rgb(var(--rose-700) / <alpha-value>)",
          800: "rgb(var(--rose-800) / <alpha-value>)",
          900: "rgb(var(--rose-900) / <alpha-value>)",
          950: "rgb(var(--rose-950) / <alpha-value>)",
        },
        white: "rgb(var(--white) / <alpha-value>)",
        canvas: "rgb(var(--bg) / <alpha-value>)",
        elevated: "rgb(var(--elevated) / <alpha-value>)",
        brand: {
          50: "#f0f7ff",
          100: "#e1efff",
          500: "#0071e3",
          600: "#0062c4",
          700: "#004f9e",
          900: "#003e7d",
        },
        surface: {
          50: "#fbfbfd",
          100: "#f5f5f7",
          200: "#e8e8ed",
        },
      },
      // Text on tinted fills stays pure white in both themes.
      textColor: {
        white: "rgb(255 255 255 / <alpha-value>)",
      },
      // Depth comes from a hairline + soft shadow in light mode and from
      // surface elevation + a brighter hairline in dark mode.
      boxShadow: {
        xs: "0 1px 1px 0 rgb(0 0 0 / 0.04)",
        sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "apple-sm":
          "0 0 0 0.5px var(--hairline-ring), 0 1px 2px rgb(0 0 0 / var(--shadow-a1)), 0 2px 6px -2px rgb(0 0 0 / var(--shadow-a1))",
        "apple-md":
          "0 0 0 0.5px var(--hairline-ring), 0 2px 4px rgb(0 0 0 / var(--shadow-a1)), 0 8px 20px -6px rgb(0 0 0 / var(--shadow-a2))",
        "apple-lg":
          "0 0 0 0.5px var(--hairline-ring), 0 4px 10px rgb(0 0 0 / var(--shadow-a1)), 0 18px 40px -12px rgb(0 0 0 / var(--shadow-a3))",
        "apple-xl":
          "0 0 0 0.5px var(--hairline-ring), 0 10px 24px rgb(0 0 0 / var(--shadow-a2)), 0 36px 72px -20px rgb(0 0 0 / var(--shadow-a4))",
        "inner-hairline": "inset 0 0.5px 0 0 rgba(255, 255, 255, 0.35)",
        glow: "0 0 0 4px rgb(var(--blue-600) / 0.18)",
      },
      borderRadius: {
        lg: "0.625rem",
        xl: "0.875rem",
        "2xl": "1.125rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.25, 0.1, 0.25, 1)",
        spring: "cubic-bezier(0.32, 0.72, 0, 1)",
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      transitionDuration: {
        DEFAULT: "200ms",
      },
      keyframes: {
        "toast-in": {
          "0%": { opacity: "0", transform: "translate(-50%, -12px) scale(0.9)" },
          "100%": { opacity: "1", transform: "translate(-50%, 0) scale(1)" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "translateY(-4px) scale(0.97)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "sheet-in": {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0) rotateX(6deg) rotateZ(-3deg)" },
          "50%": { transform: "translateY(-10px) rotateX(6deg) rotateZ(-3deg)" },
        },
      },
      animation: {
        "toast-in": "toast-in 0.5s cubic-bezier(0.32, 0.72, 0, 1) forwards",
        "fade-in": "fade-in 0.45s cubic-bezier(0.16, 1, 0.3, 1) both",
        "pop-in": "pop-in 0.22s cubic-bezier(0.16, 1, 0.3, 1) both",
        "sheet-in": "sheet-in 0.45s cubic-bezier(0.32, 0.72, 0, 1) both",
        float: "float 7s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
