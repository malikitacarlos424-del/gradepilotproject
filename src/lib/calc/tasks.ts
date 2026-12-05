import { differenceInCalendarDays } from "date-fns";

export type TaskLite = { status: "todo" | "in_progress" | "done"; priority: "low" | "medium" | "high"; deadline: string | null; completedAt: string | null };
const RANK = { high: 0, medium: 1, low: 2 } as const;

export const isOverdue = (t: Pick<TaskLite, "status" | "deadline">, now: Date) =>
  t.status !== "done" && t.deadline !== null && new Date(t.deadline).getTime() < now.getTime();

/** Open tasks first by deadline (none last, then priority); done tasks last, newest completion first. */
export function sortTasks<T extends TaskLite>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const ad = a.status === "done", bd = b.status === "done";
    if (ad !== bd) return ad ? 1 : -1;
    if (ad && bd) return (b.completedAt ?? "").localeCompare(a.completedAt ?? "");
    if (a.deadline && b.deadline && a.deadline !== b.deadline) return a.deadline.localeCompare(b.deadline);
    if (!!a.deadline !== !!b.deadline) return a.deadline ? -1 : 1;
    return RANK[a.priority] - RANK[b.priority];
  });
}

export function taskStats(list: TaskLite[], now: Date) {
  const done = list.filter((t) => t.status === "done");
  const weekAgo = now.getTime() - 7 * 24 * 3600 * 1000;
  return {
    total: list.length, done: done.length, open: list.length - done.length,
    overdue: list.filter((t) => isOverdue(t, now)).length,
    completionRate: list.length ? done.length / list.length : null,
    completedLast7Days: done.filter((t) => t.completedAt && new Date(t.completedAt).getTime() >= weekAgo).length,
  };
}

export function dueLabel(deadline: string | null, now: Date): string {
  if (!deadline) return "No deadline";
  const d = differenceInCalendarDays(new Date(deadline), now);
  if (d === 0) return new Date(deadline).getTime() < now.getTime() ? "Was due earlier today" : "Due today";
  if (d === 1) return "Due tomorrow";
  if (d > 1) return `Due in ${d} days`;
  return d === -1 ? "Overdue by 1 day" : `Overdue by ${-d} days`;
}
