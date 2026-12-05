import { describe, it, expect } from "vitest";
import { contribution, summarizeCourse, requiredAverage, requiredForAssessment, scenarios, validateAssessment } from "./grade";
import { boundaryFor } from "./grading";

const a = (id: string, weight: number, maxScore: number, score: number | null) => ({ id, name: id, weight, maxScore, score });

describe("contribution", () => {
  it("applies (score / max) * weight", () => expect(contribution(a("q", 10, 20, 15))).toBeCloseTo(7.5));
  it("returns null for an untaken assessment, never 0", () => expect(contribution(a("q", 10, 20, null))).toBeNull());
  it("throws when the score exceeds the maximum", () => expect(() => contribution(a("q", 10, 20, 21))).toThrow(RangeError));
  it("accepts a zero score as a real zero", () => expect(contribution(a("q", 10, 20, 0))).toBe(0));
});

describe("validateAssessment", () => {
  it("rejects bad weight, max and negative scores", () => {
    expect(validateAssessment(a("x", 0, 10, 1))).toBeTruthy();
    expect(validateAssessment(a("x", 101, 10, 1))).toBeTruthy();
    expect(validateAssessment(a("x", 10, 0, 1))).toBeTruthy();
    expect(validateAssessment(a("x", 10, 10, -1))).toBeTruthy();
    expect(validateAssessment(a("x", 10, 10, NaN))).toBeTruthy();
  });
});

describe("summarizeCourse", () => {
  const list = [a("quiz", 10, 20, 15), a("mid", 30, 100, 60), a("final", 60, 100, null)];
  it("sums contributions and tracks remaining weight", () => {
    const s = summarizeCourse(list);
    expect(s.earned).toBeCloseTo(7.5 + 18);
    expect(s.gradedWeight).toBe(40);
    expect(s.pendingWeight).toBe(60);
    expect(s.remainingWeight).toBe(60);
    expect(s.performanceSoFar).toBeCloseTo((25.5 / 40) * 100);
    expect(s.maxPossible).toBeCloseTo(85.5);
    expect(s.isComplete).toBe(true);
  });
  it("does not treat missing assessments as zero by default", () => {
    expect(summarizeCourse(list).performanceSoFar).toBeCloseTo(63.75);
  });
  it("treats missing as zero only when configured", () => {
    const s = summarizeCourse(list, { missingAsZero: true });
    expect(s.performanceSoFar).toBeCloseTo(25.5);
    expect(s.remainingWeight).toBe(0);
    expect(s.maxPossible).toBeCloseTo(25.5);
  });
  it("reports unallocated weight when weights total under 100", () => {
    const s = summarizeCourse([a("q", 20, 10, 5)]);
    expect(s.unallocatedWeight).toBe(80);
    expect(s.isComplete).toBe(false);
  });
  it("flags weights over 100 and excludes invalid rows", () => {
    expect(summarizeCourse([a("a", 60, 10, 5), a("b", 50, 10, 5)]).weightExceeded).toBe(true);
    const s = summarizeCourse([a("ok", 50, 10, 5), a("bad", 50, 10, 11)]);
    expect(s.issues).toHaveLength(1);
    expect(s.earned).toBeCloseTo(25);
  });
  it("handles an empty course", () => {
    const s = summarizeCourse([]);
    expect(s.earned).toBe(0);
    expect(s.performanceSoFar).toBeNull();
    expect(s.remainingWeight).toBe(100);
  });
});

describe("requiredAverage", () => {
  it("computes the needed average on the remaining weight", () => {
    const r = requiredAverage(70, 25.5, 60);
    expect(r.status).toBe("achievable");
    expect(r.requiredAverage).toBeCloseTo(((70 - 25.5) / 60) * 100);
  });
  it("detects an impossible target and reports the highest reachable", () => {
    const r = requiredAverage(90, 25.5, 60);
    expect(r.status).toBe("impossible");
    expect(r.maxPossible).toBeCloseTo(85.5);
  });
  it("accepts exactly 100% needed", () => expect(requiredAverage(85.5, 25.5, 60).status).toBe("achievable"));
  it("reports already achieved without going negative", () => {
    const r = requiredAverage(20, 25.5, 60);
    expect(r.status).toBe("achieved");
    expect(r.requiredAverage).toBe(0);
  });
  it("is impossible when nothing remains and the target is unmet", () => {
    expect(requiredAverage(70, 60, 0).status).toBe("impossible");
    expect(requiredAverage(60, 60, 0).status).toBe("achieved");
  });
  it("rejects out-of-range targets", () => {
    expect(() => requiredAverage(101, 0, 100)).toThrow(RangeError);
    expect(() => requiredAverage(-1, 0, 100)).toThrow(RangeError);
  });
});

describe("requiredForAssessment", () => {
  it("returns the raw score needed on the final exam", () => {
    const r = requiredForAssessment(70, 25.5, 60, { weight: 60, maxScore: 100 }, 0);
    expect(r.requiredPercent).toBeCloseTo(74.1667, 3);
    expect(r.requiredScore).toBeCloseTo(74.1667, 3);
  });
  it("scales to the assessment's maximum score", () => {
    expect(requiredForAssessment(70, 25.5, 60, { weight: 60, maxScore: 50 }, 0).requiredScore).toBeCloseTo(37.0833, 3);
  });
  it("lowers the requirement when other remaining work is expected to score", () => {
    const r = requiredForAssessment(70, 25.5, 80, { weight: 60, maxScore: 100 }, 50); // 20 weight elsewhere at 50% = 10
    expect(r.requiredPercent).toBeCloseTo(((70 - 25.5 - 10) / 60) * 100);
  });
  it("flags impossible with no score returned", () => {
    const r = requiredForAssessment(95, 25.5, 60, { weight: 60, maxScore: 100 }, 0);
    expect(r.status).toBe("impossible");
    expect(r.requiredScore).toBeNull();
  });
});

describe("scenarios and boundaries", () => {
  it("deduplicates and sorts targets", () => {
    expect(scenarios([70, 50, 70], 25.5, 60).map((s) => s.target)).toEqual([50, 70]);
  });
  const b = [
    { letter: "A", minPercent: 80, maxPercent: 100, gradePoints: 4 },
    { letter: "B", minPercent: 70, maxPercent: 79.99, gradePoints: 3 },
    { letter: "F", minPercent: 0, maxPercent: 49.99, gradePoints: 0 },
  ];
  it("maps percentages including gaps between boundaries", () => {
    expect(boundaryFor(b, 80)?.letter).toBe("A");
    expect(boundaryFor(b, 79.995)?.letter).toBe("B");
    expect(boundaryFor(b, 55)?.letter).toBe("F");
    expect(boundaryFor(b, NaN)).toBeNull();
  });
});
