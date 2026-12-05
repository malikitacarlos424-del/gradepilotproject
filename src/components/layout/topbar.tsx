import Link from "next/link";
import { Bell, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";
import { logout } from "@/app/actions/auth";

export function Topbar({ name, email, unread, onMenu }: { name: string; email: string; unread: number; onMenu: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-card/90 px-4 backdrop-blur lg:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu className="h-5 w-5" /></Button>
      <div className="flex-1" />
      <ThemeToggle />
      <Link href="/dashboard#notifications" className="relative inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-muted" aria-label={`Notifications (${unread} unread)`}>
        <Bell className="h-4 w-4" />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{unread > 9 ? "9+" : unread}</span>}
      </Link>
      <div className="mx-2 hidden text-right sm:block">
        <p className="text-sm font-medium leading-tight">{name}</p>
        <p className="text-xs text-muted-foreground">{email}</p>
      </div>
      <form action={logout}><Button variant="outline" size="sm" type="submit">Log out</Button></form>
    </header>
  );
}
