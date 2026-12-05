import { describe, it, expect } from "vitest";
import { computeGpa, computeCgpa, predictTarget, lowestLetterAtLeast, pointsForLetter } from "./gpa";
import { validateBoundaries } from "./grading";
import { PRESETS, SCALES } from "./presets";

const B = PRESETS[4];
const c = (id: string, credits: number, letter: string | null) => ({ id, code: id, credits, letter });

describe("computeGpa", () => {
  it("is total quality points / total credits", () => {
    const r = computeGpa([c("a", 3, "A"), c("b", 2, "C"), c("c", 1, "B")], B);
    expect(r.gpa).toBeCloseTo((12 + 4 + 3) / 6);
    expect(r.creditsCounted).toBe(6);
  });
  it("excludes ungraded courses and reports their credits as pending", () => {
    const r = computeGpa([c("a", 3, "A"), c("b", 4, null)], B);
    expect(r.gpa).toBe(4);
    expect(r.creditsPending).toBe(4);
  });
  it("returns null, not 0, when nothing is graded", () => expect(computeGpa([c("a", 3, null)], B).gpa).toBeNull());
  it("counts a real F as zero points", () => expect(computeGpa([c("a", 3, "F")], B).gpa).toBe(0));
  it("flags letters missing from the grading system instead of guessing", () => {
    const r = computeGpa([c("a", 3, "Z")], B);
    expect(r.gpa).toBeNull();
    expect(r.issues[0]).toMatch(/not in your grading system/);
  });
  it("uses the selected scale's points", () => expect(computeGpa([c("a", 3, "A")], PRESETS[5]).gpa).toBe(5));
  it("skips invalid credit hours", () => expect(computeGpa([c("a", 0, "A"), c("b", 3, "B")], B).gpa).toBe(3));
});

describe("computeCgpa", () => {
  it("weights by credits instead of averaging semester GPAs", () => {
    const r = computeCgpa([{ id: "s1", courses: [c("a", 3, "A")] }, { id: "s2", courses: [c("b", 6, "C")] }], B);
    expect(r.cgpa).toBeCloseTo(24 / 9); // 2.667, not (4 + 2) / 2 = 3
    expect(r.semesters[0].cumulativeCgpa).toBe(4);
    expect(r.semesters[1].cumulativeCgpa).toBeCloseTo(24 / 9);
  });
  it("supports incomplete semesters", () => {
    const r = computeCgpa([{ id: "s1", courses: [c("a", 3, "A")] }, { id: "s2", courses: [c("b", 3, null), c("c", 3, "B")] }], B);
    expect(r.cgpa).toBeCloseTo((12 + 9) / 6);
    expect(r.creditsPending).toBe(3);
  });
  it("handles no semesters", () => expect(computeCgpa([], B).cgpa).toBeNull());
});

describe("predictTarget", () => {
  const base = { currentCgpa: 3.0, completedCredits: 60, remainingCredits: 60, maxPoints: 4 };
  it("computes the GPA required on the remaining credits", () => {
    const r = predictTarget({ ...base, targetCgpa: 3.4 });
    expect(r.status).toBe("achievable");
    expect(r.requiredGpa).toBeCloseTo((3.4 * 120 - 180) / 60);
  });
  it("accepts a target that needs exactly the maximum", () => {
    const r = predictTarget({ ...base, targetCgpa: 3.5 });
    expect(r.status).toBe("achievable");
    expect(r.requiredGpa).toBeCloseTo(4);
  });
  it("flags an impossible target and gives the highest achievable CGPA", () => {
    const r = predictTarget({ ...base, targetCgpa: 3.6 });
    expect(r.status).toBe("impossible");
    expect(r.requiredGpa).toBeNull();
    expect(r.highestCgpa).toBeCloseTo(3.5);
  });
  it("detects an already-secured target", () => expect(predictTarget({ ...base, targetCgpa: 1.4 }).status).toBe("achieved"));
  it("handles no remaining credits", () => {
    expect(predictTarget({ ...base, remainingCredits: 0, targetCgpa: 3.0 }).status).toBe("achieved");
    expect(predictTarget({ ...base, remainingCredits: 0, targetCgpa: 3.2 }).status).toBe("impossible");
  });
  it("handles a first-semester student with no completed credits", () => {
    expect(predictTarget({ currentCgpa: 0, completedCredits: 0, remainingCredits: 120, targetCgpa: 3.5, maxPoints: 4 }).requiredGpa).toBeCloseTo(3.5);
  });
  it("rejects invalid input", () => {
    expect(() => predictTarget({ ...base, targetCgpa: 4.5 })).toThrow(RangeError);
    expect(() => predictTarget({ ...base, currentCgpa: -1, targetCgpa: 3 })).toThrow(RangeError);
    expect(() => predictTarget({ ...base, remainingCredits: -3, targetCgpa: 3 })).toThrow(RangeError);
    expect(() => predictTarget({ currentCgpa: 0, completedCredits: 0, remainingCredits: 0, targetCgpa: 3, maxPoints: 4 })).toThrow(RangeError);
    expect(() => predictTarget({ ...base, targetCgpa: NaN })).toThrow(RangeError);
  });
  it("works on a 10-point scale", () => {
    const r = predictTarget({ currentCgpa: 7, completedCredits: 30, remainingCredits: 30, targetCgpa: 8, maxPoints: 10 });
    expect(r.requiredGpa).toBeCloseTo(9);
  });
});

describe("letters and boundaries", () => {
  it("finds the lowest letter that reaches the points", () => {
    expect(lowestLetterAtLeast(B, 3.4)).toBe("A");
    expect(lowestLetterAtLeast(B, 3)).toBe("B");
    expect(lowestLetterAtLeast(B, 4.5)).toBeNull();
  });
  it("looks up points by letter", () => {
    expect(pointsForLetter(B, "C")).toBe(2);
    expect(pointsForLetter(B, null)).toBeNull();
  });
  it("accepts every built-in preset", () => {
    for (const s of SCALES) expect(validateBoundaries(PRESETS[s], s)).toEqual([]);
  });
  it("rejects overlaps, duplicate letters, bad points and missing 0/100 coverage", () => {
    const bad = [{ letter: "A", minPercent: 70, maxPercent: 100, gradePoints: 4 }, { letter: "A", minPercent: 60, maxPercent: 75, gradePoints: 9 }];
    const errs = validateBoundaries(bad, 4).join(" | ");
    expect(errs).toMatch(/used twice/);
    expect(errs).toMatch(/points must be between/);
    expect(errs).toMatch(/overlap/);
    expect(errs).toMatch(/start at 0/);
    expect(validateBoundaries([], 4)).toHaveLength(1);
  });
});
