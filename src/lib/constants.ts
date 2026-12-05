export const ASSESSMENT_TYPES = [
  { value: "quiz", label: "Quiz" },
  { value: "assignment", label: "Assignment" },
  { value: "practical", label: "Practical" },
  { value: "attendance", label: "Attendance" },
  { value: "project", label: "Project" },
  { value: "mid_semester", label: "Mid-semester test" },
  { value: "final_exam", label: "Final examination" },
  { value: "other", label: "Other" },
] as const;
export type AssessmentTypeValue = (typeof ASSESSMENT_TYPES)[number]["value"];
export const typeLabel = (v: string) => ASSESSMENT_TYPES.find((t) => t.value === v)?.label ?? v;

export const TASK_KINDS = [
  { value: "assignment", label: "Assignment" }, { value: "project", label: "Project" }, { value: "reading", label: "Reading" },
  { value: "revision", label: "Revision" }, { value: "exam_prep", label: "Exam preparation" },
] as const;
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export const TASK_STATUSES = [{ value: "todo", label: "To do" }, { value: "in_progress", label: "In progress" }, { value: "done", label: "Done" }] as const;
export const taskKindLabel = (v: string) => TASK_KINDS.find((k) => k.value === v)?.label ?? v;
