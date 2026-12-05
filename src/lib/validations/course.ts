import { z } from "zod";
import { ASSESSMENT_TYPES } from "@/lib/constants";

const num = (msg: string) => z.number({ invalid_type_error: msg, required_error: msg });

export const courseSchema = z.object({
  code: z.string().trim().min(1, "Enter the course code").max(20),
  title: z.string().trim().min(1, "Enter the course title").max(120),
  creditHours: num("Enter the credit hours").gt(0, "Credit hours must be greater than 0").max(30, "That looks too high"),
  lecturerName: z.string().trim().max(100).optional(),
  lecturerEmail: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]).optional(),
  targetPercent: z.number().min(0, "Between 0 and 100").max(100, "Between 0 and 100").nullable(),
});
export type CourseInput = z.infer<typeof courseSchema>;

export const assessmentSchema = z
  .object({
    type: z.enum(ASSESSMENT_TYPES.map((t) => t.value) as [string, ...string[]]),
    name: z.string().trim().min(1, "Enter a name").max(80),
    weight: num("Enter the weight").gt(0, "Weight must be greater than 0").max(100, "Weight cannot exceed 100"),
    maxScore: num("Enter the maximum score").gt(0, "Maximum must be greater than 0"),
    score: z.number().min(0, "Score cannot be negative").nullable(),
  })
  .refine((v) => v.score === null || v.score <= v.maxScore, { path: ["score"], message: "Score cannot exceed the maximum score" });
export type AssessmentInputForm = z.infer<typeof assessmentSchema>;
