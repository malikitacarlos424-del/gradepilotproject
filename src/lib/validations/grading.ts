import { z } from "zod";
export const semesterSchema = z.object({ name: z.string().trim().min(1, "Enter a semester name").max(60) });
export const boundariesSchema = z.object({
  scale: z.union([z.literal(4), z.literal(5), z.literal(7), z.literal(10)]),
  rows: z.array(z.object({
    letter: z.string().trim().min(1).max(4),
    minPercent: z.number().min(0).max(100),
    maxPercent: z.number().min(0).max(100),
    gradePoints: z.number().min(0),
  })).min(1).max(20),
});
