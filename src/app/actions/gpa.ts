"use server";
import { revalidatePath } from "next/cache";
import { requireUser, friendly } from "@/lib/session";
import { semesterSchema, boundariesSchema } from "@/lib/validations/grading";
import { validateBoundaries } from "@/lib/calc/grading";
import type { ActionResult } from "./auth";

const refresh = () => { revalidatePath("/courses"); revalidatePath("/analytics"); revalidatePath("/gpa"); revalidatePath("/dashboard"); revalidatePath("/calculator"); };

export async function setFinalLetter(courseId: string, letter: string | null): Promise<ActionResult> {
  const { supabase } = await requireUser();
  if (letter !== null) {
    const { data: gs } = await supabase.from("grading_systems").select("id").eq("is_default", true).maybeSingle();
    const { data: b } = gs ? await supabase.from("grade_boundaries").select("letter").eq("grading_system_id", gs.id).eq("letter", letter) : { data: [] };
    if (!b || b.length === 0) return { ok: false, error: `${letter} is not in your grading system` };
  }
  const { error } = await supabase.from("courses").update({ final_letter: letter }).eq("id", courseId);
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}

export async function createSemester(input: unknown): Promise<ActionResult & { id?: string }> {
  const parsed = semesterSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { supabase, user } = await requireUser();
  const { count } = await supabase.from("semesters").select("id", { count: "exact", head: true });
  const { data, error } = await supabase.from("semesters")
    .insert({ user_id: user.id, name: parsed.data.name, is_current: (count ?? 0) === 0 }).select("id").single();
  if (error) return { ok: false, error: error.message.includes("duplicate") ? "You already have a semester with that name" : friendly(error.message) };
  refresh();
  return { ok: true, id: data.id };
}

export async function markSemesterCurrent(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_current_semester", { p_id: id });
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}

export async function setSemesterComplete(id: string, complete: boolean): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("semesters").update({ is_complete: complete }).eq("id", id);
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}

export async function saveGradingSystem(systemId: string, input: unknown): Promise<ActionResult> {
  const parsed = boundariesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the grading table: every field needs a valid number" };
  const { scale, rows } = parsed.data;
  const problems = validateBoundaries(rows, scale);
  if (problems.length) return { ok: false, error: problems[0] };

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("replace_grade_boundaries", {
    p_system: systemId, p_scale: scale,
    p_rows: rows.map((r) => ({ letter: r.letter, min_percent: r.minPercent, max_percent: r.maxPercent, grade_points: r.gradePoints })),
  });
  if (error) return { ok: false, error: friendly(error.message) };

  const letters = new Set(rows.map((r) => r.letter));
  const { data: used } = await supabase.from("courses").select("code,final_letter").not("final_letter", "is", null);
  const orphaned = (used ?? []).filter((c) => !letters.has(c.final_letter));
  refresh();
  return { ok: true, message: orphaned.length ? `Saved. ${orphaned.map((c) => c.code).join(", ")} use a grade that no longer exists and are not counted until you re-grade them.` : "Grading system saved" };
}

export async function renameSemester(id: string, input: unknown): Promise<ActionResult> {
  const parsed = semesterSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("semesters").update({ name: parsed.data.name }).eq("id", id);
  if (error) return { ok: false, error: error.message.includes("duplicate") ? "You already have a semester with that name" : friendly(error.message) };
  refresh();
  return { ok: true };
}

/** Deletes the semester and, by database cascade, its courses and their assessments. */
export async function deleteSemester(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("semesters").delete().eq("id", id);
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}
