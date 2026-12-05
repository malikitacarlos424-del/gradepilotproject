import { createClient } from "@/lib/supabase/server";
import { loadGpaData, type Suggestion } from "@/lib/data/gpa";
import { summarizeCourse } from "@/lib/calc/grade";
import { boundaryFor } from "@/lib/calc/grading";
import { GpaWorkspace } from "@/components/gpa/gpa-workspace";

export const metadata = { title: "GPA and CGPA" };

export default async function GpaPage() {
  const supabase = await createClient();
  const data = await loadGpaData(supabase);
  const { data: rows } = await supabase.from("assessments").select("id,course_id,name,weight,max_score,score");

  // Suggest a grade from each course's assessments (only when something has been scored).
  const byCourse = new Map<string, { id: string; name: string; weight: number; maxScore: number; score: number | null }[]>();
  for (const r of rows ?? []) {
    const list = byCourse.get(r.course_id) ?? [];
    list.push({ id: r.id, name: r.name, weight: Number(r.weight), maxScore: Number(r.max_score), score: r.score === null ? null : Number(r.score) });
    byCourse.set(r.course_id, list);
  }
  const suggestions: Record<string, Suggestion> = {};
  for (const c of data.courses) {
    const s = summarizeCourse(byCourse.get(c.id) ?? [], { missingAsZero: c.missingAsZero });
    if (s.gradedWeight > 0) suggestions[c.id] = { percent: s.earned, letter: boundaryFor(data.boundaries, s.earned)?.letter ?? null, final: s.isComplete && s.remainingWeight === 0 };
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">GPA and CGPA</h1>
        <p className="text-sm text-muted-foreground">GPA = total quality points ÷ total credit hours. CGPA is credit-weighted across every semester.</p>
      </div>
      <GpaWorkspace {...data} suggestions={suggestions} />
    </div>
  );
}
