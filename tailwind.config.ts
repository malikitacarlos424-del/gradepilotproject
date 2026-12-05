import type { Config } from "tailwindcss";
const v = (n: string) => `hsl(var(--${n}) / <alpha-value>)`;
export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: v("background"), foreground: v("foreground"), card: v("card"),
        muted: v("muted"), "muted-foreground": v("muted-foreground"), border: v("border"),
        primary: v("primary"), "primary-foreground": v("primary-foreground"),
        accent: v("accent"), success: v("success"), warning: v("warning"), danger: v("danger"),
      },
      borderRadius: { lg: "0.625rem", md: "0.5rem", sm: "0.375rem" },
    },
  },
  plugins: [],
} satisfies Config;
