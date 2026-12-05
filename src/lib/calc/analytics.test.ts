import { describe, it, expect } from "vitest";
import { academicAverage, analyzeCourses, buildInsights, performanceByType, performanceTone, semesterAverages, trendOf, type AssessmentRecord, type CourseInfo } from "./analytics";
import { PRESETS } from "./presets";

const course = (id: string, credits: number, over: Partial<CourseInfo> = {}): CourseInfo => ({ id, code: id.toUpperCase(), title: id, credits, semesterId: "s1", missingAsZero: false, targetPercent: null, ...over });
const asg = (id: string, courseId: string, weight: number, score: number | null, over: Partial<AssessmentRecord> = {}): AssessmentRecord =>
  ({ id, courseId, name: id, type: "quiz", weight, maxScore: 100, score, at: "2026-01-01", ...over });

describe("analyzeCourses and academicAverage", () => {
  it("measures performance on graded work only", () => {
    const [c] = analyzeCourses([course("a", 3)], [asg("1", "a", 50, 80), asg("2", "a", 50, null)]);
    expect(c.performance).toBeCloseTo(80);
    expect(c.earned).toBeCloseTo(40);
    expect(c.gradedCount).toBe(1);
  });
  it("weights the academic average by credits", () => {
    const cs = analyzeCourses([course("a", 3), course("b", 1)], [asg("1", "a", 100, 80), asg("2", "b", 100, 40)]);
    expect(academicAverage(cs)).toBeCloseTo((3 * 80 + 1 * 40) / 4);
  });
  it("is null with nothing graded and ignores invalid scores", () => {
    expect(academicAverage(analyzeCourses([course("a", 3)], [asg("1", "a", 100, null)]))).toBeNull();
    expect(academicAverage(analyzeCourses([course("a", 3)], [asg("1", "a", 100, 150)]))).toBeNull();
  });
  it("averages per semester", () => {
    const cs = analyzeCourses([course("a", 3, { semesterId: "s1" }), course("b", 3, { semesterId: "s2" })], [asg("1", "a", 100, 70), asg("2", "b", 100, 90)]);
    expect(semesterAverages([{ id: "s1", name: "S1" }, { id: "s2", name: "S2" }], cs).map((s) => s.average)).toEqual([70, 90]);
  });
});

describe("performanceByType", () => {
  it("weights by assessment weight", () => {
    const r = performanceByType([asg("1", "a", 10, 100), asg("2", "a", 30, 50), asg("3", "a", 20, null)]);
    expect(r).toHaveLength(1);
    expect(r[0].percent).toBeCloseTo((10 + 15) / 40 * 100);
    expect(r[0].count).toBe(2);
  });
});

describe("trendOf", () => {
  it("needs at least four points", () => expect(trendOf([50, 60, 70])).toBeNull());
  it("detects improvement, decline and stability", () => {
    expect(trendOf([50, 55, 70, 75])?.direction).toBe("improving");
    expect(trendOf([80, 75, 60, 55])?.direction).toBe("declining");
    expect(trendOf([70, 71, 70, 72])?.direction).toBe("stable");
  });
  it("reports the change between halves", () => expect(trendOf([50, 50, 70, 70])?.change).toBeCloseTo(20));
});

describe("performanceTone", () => {
  const b = PRESETS[4];
  it("judges against the user's own grading system", () => {
    expect(performanceTone(b, 85)).toBe("success"); // A
    expect(performanceTone(b, 72)).toBe("success"); // B = 3 of 4
    expect(performanceTone(b, 62)).toBe("warning"); // C
    expect(performanceTone(b, 30)).toBe("danger");  // F
    expect(performanceTone(PRESETS[5], 62)).toBe("success"); // B = 4 of 5
  });
});

describe("buildInsights", () => {
  const base = { typePerf: [], semesterGpas: [], trend: null };
  it("produces nothing from no data", () => expect(buildInsights({ ...base, courses: analyzeCourses([course("a", 3)], []) })).toEqual([]));
  it("flags an unreachable target as critical and sorts it first", () => {
    const courses = analyzeCourses([course("a", 3, { targetPercent: 90 })], [asg("1", "a", 50, 40), asg("2", "a", 50, null)]);
    const out = buildInsights({ ...base, courses, semesterGpas: [{ name: "S1", gpa: 3 }, { name: "S2", gpa: 3.4 }] });
    expect(out[0].tone).toBe("danger");
    expect(out[0].text).toMatch(/can no longer be reached/);
    expect(out.some((x) => x.tone === "success" && /rose/.test(x.text))).toBe(true);
  });
  it("warns when the remaining requirement is very high", () => {
    const courses = analyzeCourses([course("a", 3, { targetPercent: 80 })], [asg("1", "a", 50, 70), asg("2", "a", 50, null)]);
    const out = buildInsights({ ...base, courses })[0]; // earned 35, needs 45 of 50 remaining = 90%
    expect(out.tone).toBe("warning");
    expect(out.text).toMatch(/90%/);
  });
  it("needs two courses with a real gap before comparing", () => {
    const close = analyzeCourses([course("a", 3), course("b", 3)], [asg("1", "a", 100, 70), asg("2", "b", 100, 72)]);
    expect(buildInsights({ ...base, courses: close })).toEqual([]);
    const far = analyzeCourses([course("a", 3), course("b", 3)], [asg("1", "a", 100, 90), asg("2", "b", 100, 60)]);
    expect(buildInsights({ ...base, courses: far })[0].text).toMatch(/Strongest course: A/);
  });
});
