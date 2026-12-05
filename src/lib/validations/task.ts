import { z } from "zod";
import { TASK_KINDS, TASK_PRIORITIES } from "@/lib/constants";

const kinds = TASK_KINDS.map((k) => k.value) as [string, ...string[]];
const base = {
  title: z.string().trim().min(1, "Enter a title").max(120),
  kind: z.enum(kinds),
  priority: z.enum(TASK_PRIORITIES),
  status: z.enum(["todo", "in_progress", "done"]),
  notes: z.string().trim().max(1000).optional(),
};

/** Used by the form: the deadline is the browser's local date-time text, or empty. */
export const taskFormSchema = z.object({
  ...base,
  deadline: z.string().refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Enter a valid date and time"),
  courseId: z.string(),
});
export type TaskFormValues = z.infer<typeof taskFormSchema>;

/** Used by the server action: the deadline has been converted to an ISO timestamp. */
export const taskSchema = z.object({ ...base, deadline: z.string().datetime().nullable(), courseId: z.string().uuid().nullable() });
