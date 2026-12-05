import { describe, it, expect } from "vitest";
import { dueLabel, isOverdue, sortTasks, taskStats, type TaskLite } from "./tasks";

const now = new Date("2026-12-05T12:00:00");
const t = (o: Partial<TaskLite> = {}): TaskLite => ({ status: "todo", priority: "medium", deadline: null, completedAt: null, ...o });

describe("isOverdue", () => {
  it("is true only for open tasks past their deadline", () => {
    expect(isOverdue(t({ deadline: "2026-12-04T09:00:00" }), now)).toBe(true);
    expect(isOverdue(t({ deadline: "2026-12-06T09:00:00" }), now)).toBe(false);
    expect(isOverdue(t({ status: "done", deadline: "2026-12-04T09:00:00" }), now)).toBe(false);
    expect(isOverdue(t(), now)).toBe(false);
  });
});

describe("sortTasks", () => {
  it("orders by deadline, then no-deadline by priority, with done tasks last", () => {
    const a = { ...t({ deadline: "2026-12-10T00:00:00" }), id: "a" };
    const b = { ...t({ deadline: "2026-12-08T00:00:00" }), id: "b" };
    const c = { ...t({ priority: "low" }), id: "c" };
    const d = { ...t({ priority: "high" }), id: "d" };
    const e = { ...t({ status: "done" as const, completedAt: "2026-12-01T00:00:00" }), id: "e" };
    const f = { ...t({ status: "done" as const, completedAt: "2026-12-03T00:00:00" }), id: "f" };
    expect(sortTasks([c, e, a, d, f, b]).map((x) => x.id)).toEqual(["b", "a", "d", "c", "f", "e"]);
  });
  it("does not change the input array", () => {
    const list = [t({ priority: "low" }), t({ priority: "high" })];
    sortTasks(list);
    expect(list[0].priority).toBe("low");
  });
});

describe("taskStats", () => {
  it("counts totals, overdue and completion", () => {
    const s = taskStats([t({ deadline: "2026-12-01T00:00:00" }), t(), t({ status: "done", completedAt: "2026-12-04T00:00:00" }), t({ status: "done", completedAt: "2026-11-01T00:00:00" })], now);
    expect(s).toMatchObject({ total: 4, done: 2, open: 2, overdue: 1, completedLast7Days: 1 });
    expect(s.completionRate).toBe(0.5);
  });
  it("handles no tasks", () => expect(taskStats([], now).completionRate).toBeNull());
});

describe("dueLabel", () => {
  it("describes deadlines in plain words", () => {
    expect(dueLabel(null, now)).toBe("No deadline");
    expect(dueLabel("2026-12-05T18:00:00", now)).toBe("Due today");
    expect(dueLabel("2026-12-05T08:00:00", now)).toBe("Was due earlier today");
    expect(dueLabel("2026-12-06T10:00:00", now)).toBe("Due tomorrow");
    expect(dueLabel("2026-12-10T10:00:00", now)).toBe("Due in 5 days");
    expect(dueLabel("2026-12-04T10:00:00", now)).toBe("Overdue by 1 day");
    expect(dueLabel("2026-12-01T10:00:00", now)).toBe("Overdue by 4 days");
  });
});
