"use server";
import { revalidatePath } from "next/cache";
import { requireUser, friendly } from "@/lib/session";
import { taskSchema } from "@/lib/validations/task";
import type { ActionResult } from "./auth";

const refresh = () => { revalidatePath("/tasks"); revalidatePath("/dashboard"); };
type Supabase = Awaited<ReturnType<typeof requireUser>>["supabase"];

// Keeps the original completion time when an already-done task is edited.
async function completedAt(supabase: Supabase, id: string | undefined, status: string) {
  if (status !== "done") return null;
  if (!id) return new Date().toISOString();
  const { data } = await supabase.from("tasks").select("completed_at").eq("id", id).maybeSingle();
  return data?.completed_at ?? new Date().toISOString();
}

export async function saveTask(input: unknown, id?: string): Promise<ActionResult> {
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const { supabase, user } = await requireUser();
  const row = {
    title: v.title, kind: v.kind, priority: v.priority, status: v.status, notes: v.notes || null,
    deadline: v.deadline, course_id: v.courseId, completed_at: await completedAt(supabase, id, v.status),
  };
  const { error } = id ? await supabase.from("tasks").update(row).eq("id", id) : await supabase.from("tasks").insert({ ...row, user_id: user.id });
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}

export async function setTaskStatus(id: string, status: "todo" | "in_progress" | "done"): Promise<ActionResult> {
  if (!["todo", "in_progress", "done"].includes(status)) return { ok: false, error: "Invalid status" };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").update({ status, completed_at: await completedAt(supabase, id, status) }).eq("id", id);
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}
