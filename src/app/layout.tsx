import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = { title: { default: "GradePilot", template: "%s | GradePilot" }, description: "Grades, GPA, targets and study planning for university students." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>);
}
