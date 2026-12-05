"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, Compass } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";
import { Button } from "@/components/ui/button";

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={onClose} aria-hidden />}
      <aside className={cn("fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[hsl(222_62%_14%)] text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")} aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between px-5">
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-semibold"><Compass className="h-5 w-5 text-[hsl(217_91%_65%)]" />GradePilot</Link>
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 lg:hidden" onClick={onClose} aria-label="Close menu"><X className="h-4 w-4" /></Button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link key={href} href={href} onClick={onClose} aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors", active ? "bg-white/15 font-medium" : "text-white/70 hover:bg-white/10 hover:text-white")}>
                <Icon className="h-4 w-4" />{label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
