import { describe, it, expect } from "vitest";
import { assessmentSchema, courseSchema } from "./course";

const base = { type: "quiz", name: "Quiz 1", weight: 10, maxScore: 20, score: 15 };
describe("assessmentSchema", () => {
  it("accepts a valid assessment and an untaken one (score null)", () => {
    expect(assessmentSchema.safeParse(base).success).toBe(true);
    expect(assessmentSchema.safeParse({ ...base, score: null }).success).toBe(true);
  });
  it("rejects a score above the maximum with a clear message", () => {
    const r = assessmentSchema.safeParse({ ...base, score: 21 });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toMatch(/exceed/);
  });
  it("rejects zero/over-100 weights, zero max, negative scores, NaN and unknown types", () => {
    for (const bad of [{ weight: 0 }, { weight: 101 }, { maxScore: 0 }, { score: -1 }, { weight: NaN }, { type: "exam" }])
      expect(assessmentSchema.safeParse({ ...base, ...bad }).success).toBe(false);
  });
});
describe("courseSchema", () => {
  const c = { code: "CSC201", title: "Data Structures", creditHours: 3, targetPercent: null };
  it("accepts valid input", () => expect(courseSchema.safeParse(c).success).toBe(true));
  it("validates the optional lecturer email", () => {
    expect(courseSchema.safeParse({ ...c, lecturerEmail: "" }).success).toBe(true);
    expect(courseSchema.safeParse({ ...c, lecturerEmail: "dr@uni.edu" }).success).toBe(true);
    expect(courseSchema.safeParse({ ...c, lecturerEmail: "not-an-email" }).success).toBe(false);
  });
  it("rejects zero credits, blank code and target over 100", () => {
    for (const bad of [{ creditHours: 0 }, { code: "  " }, { targetPercent: 101 }]) expect(courseSchema.safeParse({ ...c, ...bad }).success).toBe(false);
  });
});

import { profileSchema } from "./settings";
describe("profileSchema", () => {
  const p = { fullName: "Ada Banda", universityName: "", department: "", programme: "", academicYear: "", currentSemester: "", theme: "system", notifyExams: true, notifyDeadlines: true, notifySessions: false, notifyGoals: true };
  it("accepts a valid profile with blank optional fields", () => expect(profileSchema.safeParse(p).success).toBe(true));
  it("rejects a short name, an unknown theme and over-long text", () => {
    for (const bad of [{ fullName: "A" }, { theme: "neon" }, { department: "x".repeat(101) }]) expect(profileSchema.safeParse({ ...p, ...bad }).success).toBe(false);
  });
});
