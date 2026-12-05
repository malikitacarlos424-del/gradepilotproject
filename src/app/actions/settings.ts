"use server";
import { revalidatePath } from "next/cache";
import { requireUser, friendly } from "@/lib/session";
import { profileSchema } from "@/lib/validations/settings";
import type { ActionResult } from "./auth";

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("profiles").update({
    full_name: v.fullName, university_name: v.universityName || null, department: v.department || null, programme: v.programme || null,
    academic_year: v.academicYear || null, current_semester: v.currentSemester || null, theme: v.theme,
    notify_exams: v.notifyExams, notify_deadlines: v.notifyDeadlines, notify_sessions: v.notifySessions, notify_goals: v.notifyGoals,
  }).eq("id", user.id);
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved" };
}
