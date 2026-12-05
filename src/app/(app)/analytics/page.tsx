import Link from "next/link";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { loadGpaData } from "@/lib/data/gpa";
import { loadAssessmentRecords, toCourseInfo } from "@/lib/data/analytics";
import { computeCgpa } from "@/lib/calc/gpa";
import { academicAverage, analyzeCourses, buildInsights, performanceByType, performanceTone, semesterAverages, trendOf } from "@/lib/calc/analytics";
import { validateAssessment } from "@/lib/calc/grade";
import { StatCard } from "@/components/dashboard/stat-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InsightList } from "@/components/analytics/insights";
import { AssessmentChart, CourseComparisonChart, GpaProgressionChart, SemesterAverageChart, TrendChart, TypeChart } from "@/components/analytics/charts";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const supabase = await createClient();
  const [gd, records] = await Promise.all([loadGpaData(supabase), loadAssessmentRecords(supabase)]);

  const cg = computeCgpa(gd.semesters.map((s) => ({ id: s.id, courses: gd.courses.filter((c) => c.semesterId === s.id) })), gd.boundaries);
  const courses = analyzeCourses(gd.courses.map(toCourseInfo), records);
  const graded = records.filter((a) => a.score !== null && validateAssessment(a) === null).sort((a, b) => a.at.localeCompare(b.at));
  const typePerf = performanceByType(records);
  const trend = trendOf(graded.map((a) => (a.score! / a.maxScore) * 100));
  const maxPoints = gd.boundaries.length ? Math.max(...gd.boundaries.map((b) => b.gradePoints)) : 4;
  const nameOf = (id: string) => gd.semesters.find((s) => s.id === id)?.name ?? "";

  const progression = cg.semesters.filter((s) => s.result.gpa !== null).map((s) => ({ name: nameOf(s.id), gpa: s.result.gpa!, cgpa: s.cumulativeCgpa! }));
  const semAvg = semesterAverages(gd.semesters, courses).filter((s) => s.average !== null).map((s) => ({ name: s.name, average: s.average! }));
  const comparison = courses.filter((c) => c.performance !== null).map((c) => ({ name: c.code, performance: c.performance!, target: c.targetPercent }));
  const perCourse = courses.filter((c) => c.gradedCount > 0).map((c) => ({
    id: c.id, code: c.code,
    items: graded.filter((a) => a.courseId === c.id).map((a) => { const p = (a.score! / a.maxScore) * 100; return { name: a.name, percent: p, tone: performanceTone(gd.boundaries, p) }; }),
  }));
  const trendData = graded.map((a) => ({ name: format(new Date(a.at), "d MMM"), percent: (a.score! / a.maxScore) * 100 }));
  const insights = buildInsights({ courses, typePerf, semesterGpas: progression.map((p) => ({ name: p.name, gpa: p.gpa })), trend });
  const avg = academicAverage(courses);

  if (progression.length === 0 && graded.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <EmptyState title="Nothing to analyse yet" body="Enter assessment scores in the Grade calculator or grade a course on the GPA page. Charts and insights are built only from what you record." />
        <p className="text-center text-sm"><Link href="/calculator" className="text-accent hover:underline">Go to the Grade calculator</Link></p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Everything here comes from the scores and grades you have recorded.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Academic average" value={avg === null ? "—" : `${avg.toFixed(1)}%`} hint="Credit-weighted, graded work only" />
        <StatCard label="CGPA" value={cg.cgpa === null ? "—" : cg.cgpa.toFixed(2)} />
        <StatCard label="Graded assessments" value={String(graded.length)} />
        <StatCard label="Courses with scores" value={String(courses.filter((c) => c.gradedCount > 0).length)} />
      </div>

      <Card>
        <CardHeader><CardTitle>Insights</CardTitle></CardHeader>
        <CardContent>
          {insights.length === 0 ? <EmptyState title="No insights yet" body="Insights appear once there is enough data, such as scores in two courses, two semesters, or four graded assessments." /> : <InsightList insights={insights} />}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>GPA and CGPA progression</CardTitle></CardHeader><CardContent><GpaProgressionChart data={progression} maxPoints={maxPoints} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Semester performance</CardTitle></CardHeader><CardContent><SemesterAverageChart data={semAvg} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Course comparison</CardTitle></CardHeader><CardContent><CourseComparisonChart data={comparison} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Performance by assessment type</CardTitle></CardHeader><CardContent><TypeChart data={typePerf.map((t) => ({ name: t.label, percent: t.percent }))} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Assessment performance</CardTitle></CardHeader><CardContent><AssessmentChart courses={perCourse} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Improvement trend</CardTitle></CardHeader><CardContent><TrendChart data={trendData} /></CardContent></Card>
      </div>
    </div>
  );
}
