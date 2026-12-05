import type { createClient } from "@/lib/supabase/server";
import type { AssessmentRecord, CourseInfo } from "@/lib/calc/analytics";
import type { CourseRow } from "./gpa";

type Client = Awaited<ReturnType<typeof createClient>>;

export async function loadAssessmentRecords(supabase: Client): Promise<AssessmentRecord[]> {
  const { data } = await supabase.from("assessments").select("id,course_id,name,type,weight,max_score,score,due_date,created_at");
  return (data ?? []).map((r) => ({
    id: r.id, courseId: r.course_id, name: r.name, type: r.type, weight: Number(r.weight), maxScore: Number(r.max_score),
    score: r.score === null ? null : Number(r.score), at: r.due_date ?? r.created_at, due: r.due_date,
  }));
}

export const toCourseInfo = (c: CourseRow): CourseInfo => ({ id: c.id, code: c.code, title: c.title, credits: c.credits, semesterId: c.semesterId, missingAsZero: c.missingAsZero, targetPercent: c.targetPercent });
