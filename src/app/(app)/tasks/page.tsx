import { createClient } from "@/lib/supabase/server";
import { TasksView } from "@/components/tasks/tasks-view";
import type { TaskRow } from "@/components/tasks/task-form";

export const metadata = { title: "Tasks" };

export default async function TasksPage() {
  const supabase = await createClient();
  const [{ data: rows }, { data: courses }] = await Promise.all([
    supabase.from("tasks").select("id,title,kind,notes,deadline,priority,status,completed_at,course_id,courses(code)"),
    supabase.from("courses").select("id,code").order("code"),
  ]);
  const tasks: TaskRow[] = (rows ?? []).map((t) => ({
    id: t.id, title: t.title, kind: t.kind, notes: t.notes, deadline: t.deadline, priority: t.priority, status: t.status, completedAt: t.completed_at,
    courseId: t.course_id, courseCode: (Array.isArray(t.courses) ? t.courses[0]?.code : (t.courses as { code: string } | null)?.code) ?? null,
  }));
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">Tasks</h1><p className="text-sm text-muted-foreground">Assignments, projects, reading, revision and exam preparation.</p></div>
      <TasksView tasks={tasks} courses={courses ?? []} />
    </div>
  );
}
