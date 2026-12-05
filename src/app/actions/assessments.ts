"use server";
import { revalidatePath } from "next/cache";
import { requireUser, friendly } from "@/lib/session";
import { assessmentSchema } from "@/lib/validations/course";
import type { ActionResult } from "./auth";

async function checkWeight(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], courseId: string, weight: number, excludeId?: string): Promise<string | null> {
  const { data } = await supabase.from("assessments").select("id,weight").eq("course_id", courseId);
  const others = (data ?? []).filter((r) => r.id !== excludeId).reduce((s, r) => s + Number(r.weight), 0);
  if (others + weight > 100 + 1e-6) return `Weights would total ${+(others + weight).toFixed(2)}%. You have ${+(100 - others).toFixed(2)}% left to assign.`;
  return null;
}

export async function saveAssessment(courseId: string, input: unknown, assessmentId?: string): Promise<ActionResult> {
  const parsed = assessmentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const { supabase, user } = await requireUser();
  const weightError = await checkWeight(supabase, courseId, v.weight, assessmentId);
  if (weightError) return { ok: false, error: weightError };

  const row = { type: v.type, name: v.name, weight: v.weight, max_score: v.maxScore, score: v.score };
  const { error } = assessmentId
    ? await supabase.from("assessments").update(row).eq("id", assessmentId)
    : await supabase.from("assessments").insert({ ...row, course_id: courseId, user_id: user.id });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/calculator"); revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteAssessment(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("assessments").delete().eq("id", id);
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/calculator"); revalidatePath("/dashboard");
  return { ok: true };
}
