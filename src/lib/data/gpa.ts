import type { createClient } from "@/lib/supabase/server";
import type { Boundary } from "@/lib/calc/grading";

export type SemesterRow = { id: string; name: string; isCurrent: boolean; isComplete: boolean };
export type CourseRow = { id: string; semesterId: string; code: string; title: string; credits: number; letter: string | null; missingAsZero: boolean; targetPercent: number | null; lecturerName: string | null; lecturerEmail: string | null };
export type GradingSystem = { id: string; name: string; scale: number };
export type Suggestion = { percent: number; letter: string | null; final: boolean };

type Client = Awaited<ReturnType<typeof createClient>>;

export async function loadGpaData(supabase: Client) {
  const [sems, courses, gs] = await Promise.all([
    supabase.from("semesters").select("id,name,is_current,is_complete").order("created_at"),
    supabase.from("courses").select("id,semester_id,code,title,credit_hours,final_letter,missing_as_zero,target_percent,lecturer_name,lecturer_email").order("created_at"),
    supabase.from("grading_systems").select("id,name,gpa_scale").eq("is_default", true).maybeSingle(),
  ]);
  let boundaries: Boundary[] = [];
  if (gs.data) {
    const { data } = await supabase.from("grade_boundaries").select("letter,min_percent,max_percent,grade_points").eq("grading_system_id", gs.data.id);
    boundaries = (data ?? []).map((x) => ({ letter: x.letter, minPercent: Number(x.min_percent), maxPercent: Number(x.max_percent), gradePoints: Number(x.grade_points) }));
  }
  return {
    semesters: (sems.data ?? []).map((s): SemesterRow => ({ id: s.id, name: s.name, isCurrent: s.is_current, isComplete: s.is_complete })),
    courses: (courses.data ?? []).map((c): CourseRow => ({ id: c.id, semesterId: c.semester_id, code: c.code, title: c.title, credits: Number(c.credit_hours), letter: c.final_letter, missingAsZero: c.missing_as_zero, targetPercent: c.target_percent === null ? null : Number(c.target_percent), lecturerName: c.lecturer_name, lecturerEmail: c.lecturer_email })),
    system: gs.data ? ({ id: gs.data.id, name: gs.data.name, scale: Number(gs.data.gpa_scale) } as GradingSystem) : null,
    boundaries,
  };
}
