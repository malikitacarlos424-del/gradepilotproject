"use server";
import { revalidatePath } from "next/cache";
import { requireUser, friendly } from "@/lib/session";
import { courseSchema } from "@/lib/validations/course";
import type { ActionResult } from "./auth";

export type CreateCourseResult = ActionResult & { id?: string };

export async function createCourse(input: unknown, semesterId?: string): Promise<CreateCourseResult> {
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { supabase, user } = await requireUser();

  // Courses need a semester. Reuse the current one, or create "Semester 1" for new users.
  let { data: sem } = semesterId
    ? await supabase.from("semesters").select("id").eq("id", semesterId).maybeSingle()
    : await supabase.from("semesters").select("id").eq("is_current", true).maybeSingle();
  if (semesterId && !sem) return { ok: false, error: "Semester not found" };
  if (!sem) {
    const { data, error } = await supabase.from("semesters").insert({ user_id: user.id, name: "Semester 1", is_current: true }).select("id").single();
    if (error) return { ok: false, error: friendly(error.message) };
    sem = data;
  }
  const v = parsed.data;
  const { data, error } = await supabase.from("courses").insert({
    user_id: user.id, semester_id: sem.id, code: v.code, title: v.title, credit_hours: v.creditHours,
    lecturer_name: v.lecturerName || null, lecturer_email: v.lecturerEmail || null, target_percent: v.targetPercent,
  }).select("id").single();
  if (error) return { ok: false, error: error.message.includes("duplicate") ? `You already have ${v.code} this semester` : friendly(error.message) };
  revalidatePath("/calculator"); revalidatePath("/dashboard"); revalidatePath("/gpa");
  return { ok: true, id: data.id };
}

export async function updateCourseSettings(courseId: string, patch: { targetPercent?: number | null; missingAsZero?: boolean }): Promise<ActionResult> {
  if (patch.targetPercent != null && !(patch.targetPercent >= 0 && patch.targetPercent <= 100)) return { ok: false, error: "Target must be between 0 and 100" };
  const { supabase } = await requireUser();
  const update: Record<string, unknown> = {};
  if (patch.targetPercent !== undefined) update.target_percent = patch.targetPercent;
  if (patch.missingAsZero !== undefined) update.missing_as_zero = patch.missingAsZero;
  const { error } = await supabase.from("courses").update(update).eq("id", courseId);
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/calculator");
  return { ok: true };
}

export async function updateCourse(courseId: string, input: unknown): Promise<ActionResult> {
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("courses").update({
    code: v.code, title: v.title, credit_hours: v.creditHours, lecturer_name: v.lecturerName || null,
    lecturer_email: v.lecturerEmail || null, target_percent: v.targetPercent,
  }).eq("id", courseId);
  if (error) return { ok: false, error: error.message.includes("duplicate") ? `You already have ${v.code} in this semester` : friendly(error.message) };
  for (const p of ["/courses", "/calculator", "/gpa", "/dashboard", "/analytics"]) revalidatePath(p);
  return { ok: true };
}

export async function deleteCourse(courseId: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("courses").delete().eq("id", courseId);
  if (error) return { ok: false, error: friendly(error.message) };
  for (const p of ["/courses", "/calculator", "/gpa", "/dashboard", "/analytics"]) revalidatePath(p);
  return { ok: true };
}
