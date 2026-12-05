import { z } from "zod";
const text = (max = 100) => z.string().trim().max(max, `Keep this under ${max} characters`);
export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  universityName: text(), department: text(), programme: text(), academicYear: text(30), currentSemester: text(30),
  theme: z.enum(["light", "dark", "system"]),
  notifyExams: z.boolean(), notifyDeadlines: z.boolean(), notifySessions: z.boolean(), notifyGoals: z.boolean(),
});
export type ProfileValues = z.infer<typeof profileSchema>;
