"use client";
import { useEffect } from "react";
import { useTheme } from "next-themes";
// On a new device (no saved choice yet) apply the theme stored in the user's profile.
export function ThemeSync({ theme }: { theme: string }) {
  const { setTheme } = useTheme();
  useEffect(() => {
    try { if (!localStorage.getItem("theme")) setTheme(theme); } catch { /* storage blocked */ }
  }, [theme, setTheme]);
  return null;
}
