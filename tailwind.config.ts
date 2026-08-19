import type { Config } from "tailwindcss";

// Design tokens for N5Deal (skill: n5deal-style).
// Aesthetic reference: corporate B2B M&A marketplace — dark navy/graphite primary,
// a single warm accent for CTAs, neutral light surface, tabular numerals for money.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#132A4F",
          50: "#EEF2F8",
          100: "#D9E2EF",
          200: "#B3C5DF",
          300: "#7D97BF",
          400: "#4C6C99",
          500: "#26456F",
          600: "#1B345A",
          700: "#132A4F",
          800: "#0F2140",
          900: "#0B1830",
          950: "#070F20",
        },
        accent: {
          DEFAULT: "#C89B3C",
          50: "#FBF5E7",
          100: "#F5E7C3",
          200: "#EBD08A",
          300: "#DDB861",
          400: "#C89B3C",
          500: "#AD8130",
          600: "#8C6726",
          700: "#6B4E1D",
        },
        surface: {
          DEFAULT: "#F7F8FA",
          card: "#FFFFFF",
          border: "#E2E5EA",
          muted: "#EDEFF3",
        },
        ink: {
          DEFAULT: "#101828",
          muted: "#5B647A",
          // Darkened from the original #8A93A6 (~2.9:1 on white) to meet WCAG AA
          // 4.5:1 for normal text on both surface.DEFAULT and surface.card.
          faint: "#6B7280",
        },
        status: {
          active: "#0F7B4E",
          activeBg: "#E6F5EC",
          pending: "#B45309",
          pendingBg: "#FDF1DE",
          sold: "#475569",
          soldBg: "#EEF1F4",
          draft: "#6B7280",
          draftBg: "#F1F2F4",
          // Darkened from the original #94A3B8 (~2.4:1 on archivedBg) to meet WCAG AA.
          archived: "#5B6B82",
          archivedBg: "#F3F4F6",
          suspended: "#B91C1C",
          suspendedBg: "#FDECEC",
          removed: "#7F1D1D",
          removedBg: "#F7E4E4",
          open: "#1B345A",
          openBg: "#EAF0F9",
          closed: "#6B7280",
          closedBg: "#F1F2F4",
        },
      },
      fontFamily: {
        // Actually loaded via next/font in app/layout.tsx (IBM Plex Sans/Mono) and
        // exposed as CSS variables; the rest of the stack is just the system fallback.
        sans: [
          "var(--font-sans)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "Liberation Mono",
          "monospace",
        ],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(16, 24, 40, 0.06), 0 1px 3px 0 rgba(16, 24, 40, 0.08)",
        panel: "0 2px 8px 0 rgba(16, 24, 40, 0.08)",
      },
      borderRadius: {
        md: "6px",
        lg: "10px",
      },
    },
  },
  plugins: [],
};

export default config;
