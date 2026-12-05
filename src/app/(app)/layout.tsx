import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeSync } from "@/components/layout/theme-sync";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: profile }, { count }] = await Promise.all([
    supabase.from("profiles").select("full_name,theme").eq("id", user.id).maybeSingle(),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  return (
    <AppShell name={profile?.full_name || "Student"} email={user.email ?? ""} unread={count ?? 0}>
      <ThemeSync theme={profile?.theme ?? "system"} />
      {children}
    </AppShell>
  );
}
