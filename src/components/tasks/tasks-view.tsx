"use client";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteTask, setTaskStatus } from "@/app/actions/tasks";
import { dueLabel, isOverdue, sortTasks, taskStats } from "@/lib/calc/tasks";
import { taskKindLabel } from "@/lib/constants";
import { StatCard } from "@/components/dashboard/stat-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TaskForm, type TaskRow } from "./task-form";

type Filter = "open" | "done" | "all";
type Modal = { t: "form"; task?: TaskRow } | { t: "delete"; task: TaskRow } | null;
const PRIORITY = { high: "text-danger", medium: "text-warning", low: "text-muted-foreground" } as const;

export function TasksView({ tasks, courses }: { tasks: TaskRow[]; courses: { id: string; code: string }[] }) {
  const [filter, setFilter] = useState<Filter>("open");
  const [modal, setModal] = useState<Modal>(null);
  const [, start] = useTransition();
  const now = useMemo(() => new Date(), []);
  const stats = taskStats(tasks, now);
  const shown = useMemo(() => sortTasks(tasks).filter((t) => (filter === "all" ? true : filter === "done" ? t.status === "done" : t.status !== "done")), [tasks, filter]);
  const close = () => setModal(null);

  const toggle = (t: TaskRow) => start(async () => {
    const r = await setTaskStatus(t.id, t.status === "done" ? "todo" : "done");
    if (!r.ok) toast.error(r.error);
  });
  const remove = (t: TaskRow) => start(async () => {
    const r = await deleteTask(t.id);
    if (!r.ok) { toast.error(r.error); return; }
    toast.success("Task deleted"); close();
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open tasks" value={String(stats.open)} />
        <StatCard label="Overdue" value={String(stats.overdue)} tone={stats.overdue > 0 ? "danger" : "default"} />
        <StatCard label="Completed this week" value={String(stats.completedLast7Days)} tone={stats.completedLast7Days > 0 ? "success" : "default"} />
        <StatCard label="Completion rate" value={stats.completionRate === null ? "—" : `${Math.round(stats.completionRate * 100)}%`} hint={`${stats.done} of ${stats.total} done`} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Filter tasks" className="flex gap-1">
          {(["open", "done", "all"] as Filter[]).map((f) => (
            <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</Button>
          ))}
        </div>
        <Button onClick={() => setModal({ t: "form" })}><Plus className="h-4 w-4" />New task</Button>
      </div>

      {shown.length === 0 ? (
        <EmptyState title={tasks.length === 0 ? "No tasks yet" : filter === "done" ? "Nothing completed yet" : "All clear"} body={tasks.length === 0 ? "Add assignments, projects, reading and revision with deadlines so nothing slips." : "No tasks match this filter."} />
      ) : (
        <Card><CardContent className="p-0"><ul className="divide-y divide-border">
          {shown.map((t) => {
            const overdue = isOverdue(t, now);
            return (
              <li key={t.id} className="flex items-start gap-3 px-4 py-3">
                <input type="checkbox" className="mt-1 h-4 w-4" checked={t.status === "done"} onChange={() => toggle(t)} aria-label={`Mark ${t.title} ${t.status === "done" ? "not done" : "done"}`} />
                <div className="min-w-0 flex-1">
                  <p className={cn("font-medium", t.status === "done" && "text-muted-foreground line-through")}>{t.title}</p>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span>{taskKindLabel(t.kind)}</span>{t.courseCode && <span>{t.courseCode}</span>}
                    <span className={cn("font-medium", PRIORITY[t.priority])}>{t.priority} priority</span>
                    {t.status === "in_progress" && <span className="text-accent">In progress</span>}
                    {t.status !== "done" && <span className={cn(overdue && "font-medium text-danger")}>{dueLabel(t.deadline, now)}</span>}
                  </p>
                  {t.notes && <p className="mt-1 text-sm text-muted-foreground">{t.notes}</p>}
                </div>
                <Button size="sm" variant="ghost" aria-label={`Edit ${t.title}`} onClick={() => setModal({ t: "form", task: t })}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="ghost" aria-label={`Delete ${t.title}`} onClick={() => setModal({ t: "delete", task: t })}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button>
              </li>
            );
          })}
        </ul></CardContent></Card>
      )}

      <Dialog open={modal?.t === "form"} onClose={close} title={modal?.t === "form" && modal.task ? "Edit task" : "New task"}>
        {modal?.t === "form" && <TaskForm task={modal.task} courses={courses} onDone={close} />}
      </Dialog>
      <Dialog open={modal?.t === "delete"} onClose={close} title="Delete task">
        {modal?.t === "delete" && (
          <div className="space-y-4">
            <p className="text-sm">Delete &ldquo;{modal.task.title}&rdquo;? This cannot be undone.</p>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={close}>Cancel</Button><Button variant="danger" onClick={() => remove(modal.task)}>Delete</Button></div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
