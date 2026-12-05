"use client";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { toast } from "sonner";
import { taskFormSchema, type TaskFormValues } from "@/lib/validations/task";
import { saveTask } from "@/app/actions/tasks";
import { TASK_KINDS, TASK_PRIORITIES, TASK_STATUSES } from "@/lib/constants";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export type TaskRow = {
  id: string; title: string; kind: string; notes: string | null; deadline: string | null; priority: "low" | "medium" | "high";
  status: "todo" | "in_progress" | "done"; completedAt: string | null; courseId: string | null; courseCode: string | null;
};

export function TaskForm({ task, courses, onDone }: { task?: TaskRow; courses: { id: string; code: string }[]; onDone: () => void }) {
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: task
      ? { title: task.title, kind: task.kind, priority: task.priority, status: task.status, notes: task.notes ?? "", courseId: task.courseId ?? "", deadline: task.deadline ? format(new Date(task.deadline), "yyyy-MM-dd'T'HH:mm") : "" }
      : { title: "", kind: "assignment", priority: "medium", status: "todo", notes: "", courseId: "", deadline: "" },
  });
  const submit = (v: TaskFormValues) => start(async () => {
    const r = await saveTask({ ...v, deadline: v.deadline ? new Date(v.deadline).toISOString() : null, courseId: v.courseId || null }, task?.id);
    if (!r.ok) { toast.error(r.error); return; }
    toast.success(task ? "Task updated" : "Task added");
    onDone();
  });
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <Field id="tTitle" label="Title" error={errors.title?.message}><Input id="tTitle" {...register("title")} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="tKind" label="Type"><Select id="tKind" {...register("kind")}>{TASK_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</Select></Field>
        <Field id="tPriority" label="Priority"><Select id="tPriority" {...register("priority")}>{TASK_PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</Select></Field>
        <Field id="tDeadline" label="Deadline (optional)" error={errors.deadline?.message}><Input id="tDeadline" type="datetime-local" {...register("deadline")} /></Field>
        <Field id="tCourse" label="Course (optional)"><Select id="tCourse" {...register("courseId")}><option value="">None</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}</Select></Field>
      </div>
      {task && <Field id="tStatus" label="Status"><Select id="tStatus" {...register("status")}>{TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>}
      <Field id="tNotes" label="Notes (optional)" error={errors.notes?.message}>
        <textarea id="tNotes" rows={3} className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm" {...register("notes")} />
      </Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save task"}</Button></div>
    </form>
  );
}
