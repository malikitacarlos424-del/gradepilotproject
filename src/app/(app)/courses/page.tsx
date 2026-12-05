import { createClient } from "@/lib/supabase/server";
import { loadGpaData } from "@/lib/data/gpa";
import { loadAssessmentRecords, toCourseInfo } from "@/lib/data/analytics";
import { analyzeCourses, performanceTone } from "@/lib/calc/analytics";
import { validateAssessment } from "@/lib/calc/grade";
import { CoursesView, type Group } from "@/components/courses/courses-view";

export const metadata = { title: "Courses" };

export default async function CoursesPage() {
  const supabase = await createClient();
  const [gd, records] = await Promise.all([loadGpaData(supabase), loadAssessmentRecords(supabase)]);
  const analysed = analyzeCourses(gd.courses.map(toCourseInfo), records);
  const now = new Date().toISOString();

  const groups: Group[] = gd.semesters.map((semester) => ({
    semester,
    courses: gd.courses.filter((c) => c.semesterId === semester.id).map((c) => {
      const a = analysed.find((x) => x.id === c.id)!;
      const mine = records.filter((r) => r.courseId === c.id);
      return {
        id: c.id, code: c.code, title: c.title, credits: c.credits, lecturerName: c.lecturerName, lecturerEmail: c.lecturerEmail,
        targetPercent: c.targetPercent, letter: c.letter, earned: a.earned, performance: a.performance, remainingWeight: a.remainingWeight, maxPossible: a.maxPossible,
        items: mine.filter((r) => r.score !== null && validateAssessment(r) === null).sort((x, y) => x.at.localeCompare(y.at))
          .map((r) => { const p = (r.score! / r.maxScore) * 100; return { name: r.name, percent: p, tone: performanceTone(gd.boundaries, p) }; }),
        upcoming: mine.filter((r) => r.score === null && r.due && r.due >= now).sort((x, y) => x.due!.localeCompare(y.due!)).slice(0, 3).map((r) => ({ name: r.name, due: r.due! })),
      };
    }),
  }));

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">Courses</h1><p className="text-sm text-muted-foreground">Manage your courses by semester. Scores are entered in the Grade calculator.</p></div>
      <CoursesView groups={groups} />
    </div>
  );
}
