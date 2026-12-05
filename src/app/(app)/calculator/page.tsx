import { createClient } from "@/lib/supabase/server";
import { summarizeCourse } from "@/lib/calc/grade";
import { boundaryFor, type Boundary } from "@/lib/calc/grading";
import { CourseSwitcher } from "@/components/calculator/course-switcher";
import { AssessmentTable } from "@/components/calculator/assessment-table";
import { Summary } from "@/components/calculator/summary";
import { ReverseCalculator } from "@/components/calculator/reverse-calculator";
import { EmptyState } from "@/components/dashboard/empty-state";

export const metadata = { title: "Grade calculator" };

export default async function CalculatorPage({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { course: courseParam } = await searchParams;
  const supabase = await createClient();

  const { data: courses } = await supabase.from("courses").select("id,code,title,target_percent,missing_as_zero").order("created_at");
  const list = courses ?? [];
  const course = list.find((c) => c.id === courseParam) ?? list[0];

  let items: { id: string; type: string; name: string; weight: number; maxScore: number; score: number | null }[] = [];
  let boundaries: Boundary[] = [];
  if (course) {
    const [{ data: rows }, { data: gs }] = await Promise.all([
      supabase.from("assessments").select("id,type,name,weight,max_score,score").eq("course_id", course.id).order("created_at"),
      supabase.from("grading_systems").select("id").eq("is_default", true).maybeSingle(),
    ]);
    items = (rows ?? []).map((r) => ({ id: r.id, type: r.type, name: r.name, weight: Number(r.weight), maxScore: Number(r.max_score), score: r.score === null ? null : Number(r.score) }));
    if (gs) {
      const { data: b } = await supabase.from("grade_boundaries").select("letter,min_percent,max_percent,grade_points").eq("grading_system_id", gs.id);
      boundaries = (b ?? []).map((x) => ({ letter: x.letter, minPercent: Number(x.min_percent), maxPercent: Number(x.max_percent), gradePoints: Number(x.grade_points) }));
    }
  }

  const missingAsZero = !!course?.missing_as_zero;
  const summary = summarizeCourse(items, { missingAsZero });
  const letter = boundaryFor(boundaries, summary.earned)?.letter ?? null;
  const pending = items.filter((i) => i.score === null && !missingAsZero).map(({ id, name, weight, maxScore }) => ({ id, name, weight, maxScore }));
  const target = course?.target_percent != null ? Number(course.target_percent) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Grade calculator</h1>
        <p className="text-sm text-muted-foreground">Weighted contribution = (score ÷ maximum) × weight. Everything saves automatically.</p>
      </div>
      <CourseSwitcher courses={list.map((c) => ({ id: c.id, code: c.code, title: c.title }))} selectedId={course?.id} />
      {!course ? (
        <EmptyState title="Create your first course" body="Add a course, then enter its assessments to see your weighted grade." />
      ) : (
        <>
          <Summary courseId={course.id} summary={summary} letter={letter} missingAsZero={missingAsZero} target={target} />
          <AssessmentTable courseId={course.id} items={items} totalWeight={summary.totalWeight} />
          <ReverseCalculator key={`${course.id}-${course.target_percent}`} courseId={course.id} earned={summary.earned} remainingWeight={summary.remainingWeight}
            pending={pending} boundaries={boundaries} initialTarget={target} currentAverage={summary.performanceSoFar} />
        </>
      )}
    </div>
  );
}
