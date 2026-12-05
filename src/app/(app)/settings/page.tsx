import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/settings/settings-form";
import type { ProfileValues } from "@/lib/validations/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const defaults: ProfileValues = {
    fullName: p?.full_name ?? "", universityName: p?.university_name ?? "", department: p?.department ?? "", programme: p?.programme ?? "",
    academicYear: p?.academic_year ?? "", currentSemester: p?.current_semester ?? "",
    theme: (["light", "dark", "system"].includes(p?.theme) ? p.theme : "system") as ProfileValues["theme"],
    notifyExams: p?.notify_exams ?? true, notifyDeadlines: p?.notify_deadlines ?? true, notifySessions: p?.notify_sessions ?? true, notifyGoals: p?.notify_goals ?? true,
  };
  return (
    <div className="max-w-3xl space-y-6">
      <div><h1 className="text-2xl font-semibold">Settings</h1><p className="text-sm text-muted-foreground">Your profile, theme and notification preferences.</p></div>
      <SettingsForm email={user.email ?? ""} defaults={defaults} />
    </div>
  );
}
