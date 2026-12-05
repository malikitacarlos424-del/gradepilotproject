import { format, formatDistanceToNow } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadGpaData } from "@/lib/data/gpa";
import { computeCgpa } from "@/lib/calc/gpa";
import { academicAverage, analyzeCourses } from "@/lib/calc/analytics";
import { loadAssessmentRecords, toCourseInfo } from "@/lib/data/analytics";

export const metadata = { title: "Dashboard" };
const EXAM_TYPES = ["mid_semester", "final_exam"];

type Upcoming = { id: string; title: string; when: string; sub?: string };
type AssessmentRow = { id: string; name: string; type: string; due_date: string | null; courses: { code: string } | { code: string }[] | null };
const code = (c: AssessmentRow["courses"]) => (Array.isArray(c) ? c[0]?.code : c?.code);

export default async function DashboardPage() {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const [profile, semester, courses, goals, assessments, events, tasks, notes, recent] = await Promise.all([
    supabase.from("profiles").select("full_name").maybeSingle(),
    supabase.from("semesters").select("id,name").eq("is_current", true).maybeSingle(),
    supabase.from("courses").select("id", { count: "exact", head: true }),
    supabase.from("academic_goals").select("type,target_value").in("type", ["target_gpa", "target_cgpa"]).is("achieved_at", null),
    supabase.from("assessments").select("id,name,type,due_date,courses(code)").is("score", null).gte("due_date", now).order("due_date").limit(20),
    supabase.from("calendar_events").select("id,title,starts_at,kind").eq("kind", "exam").gte("starts_at", now).order("starts_at").limit(5),
    supabase.from("tasks").select("id,title,deadline,priority").neq("status", "done").not("deadline", "is", null).gte("deadline", now).order("deadline").limit(5),
    supabase.from("notifications").select("id,title,body,created_at").is("read_at", null).order("created_at", { ascending: false }).limit(5),
    supabase.from("tasks").select("id,title,status,created_at").order("created_at", { ascending: false }).limit(5),
  ]);

  const gd = await loadGpaData(supabase);
  const cg = computeCgpa(gd.semesters.map((x) => ({ id: x.id, courses: gd.courses.filter((c) => c.semesterId === x.id) })), gd.boundaries);
  const curId = gd.semesters.find((x) => x.isCurrent)?.id;
  const semGpa = cg.semesters.find((x) => x.id === curId)?.result.gpa ?? null;
  const avg = academicAverage(analyzeCourses(gd.courses.map(toCourseInfo), await loadAssessmentRecords(supabase)));
  const f2 = (n: number | null) => (n === null ? "—" : n.toFixed(2));

  const rows = (assessments.data ?? []) as AssessmentRow[];
  const toUp = (a: AssessmentRow): Upcoming => ({ id: a.id, title: a.name, when: a.due_date!, sub: code(a.courses) });
  const asgn = rows.filter((a) => !EXAM_TYPES.includes(a.type)).slice(0, 5).map(toUp);
  const exams: Upcoming[] = [
    ...rows.filter((a) => EXAM_TYPES.includes(a.type)).map(toUp),
    ...(events.data ?? []).map((e) => ({ id: e.id, title: e.title, when: e.starts_at })),
  ].sort((a, b) => a.when.localeCompare(b.when)).slice(0, 5);

  const targetGpa = goals.data?.find((g) => g.type === "target_gpa")?.target_value;
  const targetCgpa = goals.data?.find((g) => g.type === "target_cgpa")?.target_value;
  const firstName = (profile.data?.full_name ?? "").split(" ")[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{firstName ? `Hello, ${firstName}` : "Dashboard"}</h1>
        <p className="text-sm text-muted-foreground">{semester.data ? `Current semester: ${semester.data.name}` : "You have not set a current semester yet."}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Semester GPA" value={f2(semGpa)} hint={semGpa === null ? "Appears once courses have final grades" : "Graded courses this semester"} />
        <StatCard label="CGPA" value={f2(cg.cgpa)} hint="Credit-weighted across semesters" />
        <StatCard label="Target GPA" value={targetGpa != null ? Number(targetGpa).toFixed(2) : "—"} hint={targetGpa == null ? "No goal set" : undefined} />
        <StatCard label="Target CGPA" value={targetCgpa != null ? Number(targetCgpa).toFixed(2) : "—"} hint={targetCgpa == null ? "No goal set" : undefined} />
        <StatCard label="Academic average" value={avg === null ? "—" : `${avg.toFixed(1)}%`} hint="Credit-weighted, graded work only" />
        <StatCard label="Registered courses" value={String(courses.count ?? 0)} />
        <StatCard label="Upcoming assignments" value={String(asgn.length)} tone={asgn.length > 3 ? "warning" : "default"} />
        <StatCard label="Upcoming exams" value={String(exams.length)} tone={exams.length > 0 ? "warning" : "default"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ListCard title="Upcoming assignments" empty={["No upcoming assignments", "Assessments with a due date and no score show up here."]} items={asgn} />
        <ListCard title="Upcoming examinations" empty={["No upcoming examinations", "Mid-semester and final exams with a date show up here."]} items={exams} />
        <ListCard title="Tasks due soon" empty={["No tasks with deadlines", "Add tasks with a deadline to see them here."]} items={(tasks.data ?? []).map((t) => ({ id: t.id, title: t.title, when: t.deadline!, sub: `${t.priority} priority` }))} />
        <Card id="notifications">
          <CardHeader><CardTitle>Notifications</CardTitle></CardHeader>
          <CardContent>
            {(notes.data ?? []).length === 0 ? <EmptyState title="You are all caught up" body="Reminders for exams, deadlines and goals appear here." /> : (
              <ul className="divide-y divide-border">
                {notes.data!.map((n) => (
                  <li key={n.id} className="py-2"><p className="text-sm font-medium">{n.title}</p>{n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Recent activity</CardTitle></CardHeader>
          <CardContent>
            {(recent.data ?? []).length === 0 ? <EmptyState title="No activity yet" body="Tasks, grades and study sessions you add will be listed here." /> : (
              <ul className="divide-y divide-border">
                {recent.data!.map((r) => (
                  <li key={r.id} className="flex items-center justify-between py-2 text-sm"><span>Task added: {r.title}</span><span className="text-muted-foreground">{formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}</span></li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ListCard({ title, items, empty }: { title: string; items: Upcoming[]; empty: [string, string] }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        {items.length === 0 ? <EmptyState title={empty[0]} body={empty[1]} /> : (
          <ul className="divide-y divide-border">
            {items.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate">{i.title}{i.sub && <span className="ml-2 text-muted-foreground">{i.sub}</span>}</span>
                <time className="shrink-0 text-muted-foreground" dateTime={i.when}>{format(new Date(i.when), "d MMM, HH:mm")}</time>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
