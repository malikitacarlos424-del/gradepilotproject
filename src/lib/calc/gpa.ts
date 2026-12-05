/**
 * Pure GPA / CGPA / target maths.
 * GPA  = total quality points / total credit hours (graded courses only).
 * CGPA = cumulative quality points / cumulative credit hours (credit-weighted, never an average of GPAs).
 * Courses without a grade are "pending": they are excluded until graded, so incomplete semesters work.
 */
import { EPS } from "./grade";
import type { Boundary } from "./grading";

export type GradedCourse = { id: string; code: string; credits: number; letter: string | null };
export type GpaResult = { gpa: number | null; qualityPoints: number; creditsCounted: number; creditsPending: number; issues: string[] };

export function pointsForLetter(boundaries: Boundary[], letter: string | null): number | null {
  if (!letter) return null;
  return boundaries.find((x) => x.letter === letter)?.gradePoints ?? null;
}

export function computeGpa(courses: GradedCourse[], boundaries: Boundary[]): GpaResult {
  let qualityPoints = 0, creditsCounted = 0, creditsPending = 0;
  const issues: string[] = [];
  for (const c of courses) {
    if (!Number.isFinite(c.credits) || c.credits <= 0) { issues.push(`${c.code}: invalid credit hours`); continue; }
    const pts = pointsForLetter(boundaries, c.letter);
    if (pts === null) {
      creditsPending += c.credits;
      if (c.letter) issues.push(`${c.code}: grade "${c.letter}" is not in your grading system`);
      continue;
    }
    qualityPoints += pts * c.credits;
    creditsCounted += c.credits;
  }
  return { gpa: creditsCounted > EPS ? qualityPoints / creditsCounted : null, qualityPoints, creditsCounted, creditsPending, issues };
}

export type SemesterGpa = { id: string; result: GpaResult; cumulativeCgpa: number | null };
export type CgpaResult = { cgpa: number | null; qualityPoints: number; creditsCounted: number; creditsPending: number; semesters: SemesterGpa[] };

/** Semesters must be in chronological order; cumulativeCgpa is the CGPA after each one. */
export function computeCgpa(semesters: { id: string; courses: GradedCourse[] }[], boundaries: Boundary[]): CgpaResult {
  let qp = 0, credits = 0, pending = 0;
  const out: SemesterGpa[] = semesters.map((s) => {
    const result = computeGpa(s.courses, boundaries);
    qp += result.qualityPoints; credits += result.creditsCounted; pending += result.creditsPending;
    return { id: s.id, result, cumulativeCgpa: credits > EPS ? qp / credits : null };
  });
  return { cgpa: credits > EPS ? qp / credits : null, qualityPoints: qp, creditsCounted: credits, creditsPending: pending, semesters: out };
}

export type TargetInput = { currentCgpa: number; completedCredits: number; remainingCredits: number; targetCgpa: number; maxPoints: number; minPoints?: number };
export type TargetStatus = "achieved" | "achievable" | "impossible";
export type TargetResult = {
  status: TargetStatus;
  requiredGpa: number | null; // average GPA needed on the remaining credits
  highestCgpa: number;        // best reachable CGPA
  lowestCgpa: number;
};

export function predictTarget(i: TargetInput): TargetResult {
  const min = i.minPoints ?? 0;
  const { currentCgpa: cgpa, completedCredits: C, remainingCredits: R, targetCgpa: target, maxPoints: max } = i;
  if (![cgpa, C, R, target, max, min].every(Number.isFinite)) throw new RangeError("Enter numbers in every field");
  if (cgpa < 0 || cgpa > max) throw new RangeError(`Current CGPA must be between 0 and ${max}`);
  if (target < 0 || target > max) throw new RangeError(`Target CGPA must be between 0 and ${max}`);
  if (C < 0 || R < 0) throw new RangeError("Credit hours cannot be negative");
  const total = C + R;
  if (total <= 0) throw new RangeError("Enter completed or remaining credit hours");

  const highestCgpa = (cgpa * C + max * R) / total;
  const lowestCgpa = (cgpa * C + min * R) / total;
  if (R === 0) return { status: cgpa + EPS >= target ? "achieved" : "impossible", requiredGpa: null, highestCgpa, lowestCgpa };

  const required = (target * total - cgpa * C) / R;
  if (required <= min + EPS) return { status: "achieved", requiredGpa: min, highestCgpa, lowestCgpa };
  if (required > max + EPS) return { status: "impossible", requiredGpa: null, highestCgpa, lowestCgpa };
  return { status: "achievable", requiredGpa: required, highestCgpa, lowestCgpa };
}

/** The lowest letter whose points reach `points`, e.g. 3.4 -> "A" on a scale where B=3 and A=4. */
export function lowestLetterAtLeast(boundaries: Boundary[], points: number): string | null {
  const c = boundaries.filter((b) => b.gradePoints + EPS >= points).sort((a, b) => a.gradePoints - b.gradePoints);
  return c[0]?.letter ?? null;
}
