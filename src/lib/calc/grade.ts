/**
 * Pure grade calculations. No I/O. Percentages are 0-100.
 * Rules: weighted contribution = score / maxScore * weight.
 * A score of null means "not yet taken" and is never counted as zero
 * unless missingAsZero is set explicitly.
 */
export const EPS = 1e-9;
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export type AssessmentInput = { id: string; name: string; weight: number; maxScore: number; score: number | null };

/** Returns a problem description, or null if the assessment is valid. */
export function validateAssessment(a: AssessmentInput): string | null {
  if (!Number.isFinite(a.weight) || a.weight <= 0 || a.weight > 100) return `${a.name}: weight must be between 0 and 100`;
  if (!Number.isFinite(a.maxScore) || a.maxScore <= 0) return `${a.name}: maximum score must be greater than 0`;
  if (a.score !== null) {
    if (!Number.isFinite(a.score) || a.score < 0) return `${a.name}: score cannot be negative`;
    if (a.score > a.maxScore) return `${a.name}: score cannot exceed the maximum of ${a.maxScore}`;
  }
  return null;
}

/** Weighted contribution, or null when the assessment has no score yet. */
export function contribution(a: AssessmentInput): number | null {
  const problem = validateAssessment(a);
  if (problem) throw new RangeError(problem);
  return a.score === null ? null : (a.score / a.maxScore) * a.weight;
}

export type CourseSummary = {
  earned: number;            // sum of weighted contributions (the overall course percentage so far)
  gradedWeight: number;      // weight of assessments counted as taken
  pendingWeight: number;     // weight of defined assessments with no score
  unallocatedWeight: number; // weight not yet assigned to any assessment
  remainingWeight: number;   // 100 - gradedWeight: what is still to be earned
  totalWeight: number;
  performanceSoFar: number | null; // average % on counted work, null if nothing counted
  maxPossible: number;       // best case if every remaining mark is earned
  isComplete: boolean;       // weights total exactly 100
  weightExceeded: boolean;
  issues: string[];          // invalid assessments (excluded from every figure)
};

export function summarizeCourse(list: AssessmentInput[], opts: { missingAsZero?: boolean } = {}): CourseSummary {
  const issues: string[] = [];
  const valid: AssessmentInput[] = [];
  for (const a of list) {
    const p = validateAssessment(a);
    if (p) issues.push(p); else valid.push(a);
  }
  const totalWeight = valid.reduce((s, a) => s + a.weight, 0);
  const graded = valid.filter((a) => a.score !== null);
  const earned = graded.reduce((s, a) => s + contribution(a)!, 0);
  const takenWeight = graded.reduce((s, a) => s + a.weight, 0);
  const pendingWeight = totalWeight - takenWeight;
  const gradedWeight = opts.missingAsZero ? takenWeight + pendingWeight : takenWeight;
  const weightExceeded = totalWeight > 100 + 1e-6;
  const unallocatedWeight = Math.max(0, 100 - totalWeight);
  const remainingWeight = Math.max(0, 100 - gradedWeight);
  return {
    earned, gradedWeight, pendingWeight, unallocatedWeight, remainingWeight, totalWeight,
    performanceSoFar: gradedWeight > EPS ? (earned / gradedWeight) * 100 : null,
    maxPossible: earned + remainingWeight,
    isComplete: Math.abs(totalWeight - 100) < 1e-6,
    weightExceeded, issues,
  };
}

export type ReverseStatus = "achieved" | "achievable" | "impossible";
export type ReverseResult = {
  status: ReverseStatus;
  /** Average % needed on all remaining weight. 0 when already secured, null when nothing remains. */
  requiredAverage: number | null;
  maxPossible: number;
};

function assertTarget(target: number) {
  if (!Number.isFinite(target) || target < 0 || target > 100) throw new RangeError("Target must be between 0 and 100");
}

export function requiredAverage(target: number, earned: number, remainingWeight: number): ReverseResult {
  assertTarget(target);
  const maxPossible = earned + remainingWeight;
  const needed = target - earned;
  if (needed <= EPS) return { status: "achieved", requiredAverage: 0, maxPossible };
  if (remainingWeight <= EPS) return { status: "impossible", requiredAverage: null, maxPossible };
  const req = (needed / remainingWeight) * 100;
  return { status: req > 100 + EPS ? "impossible" : "achievable", requiredAverage: req, maxPossible };
}

export type RequiredForAssessment = ReverseResult & { requiredScore: number | null; requiredPercent: number | null };

/**
 * Score needed on one remaining assessment, assuming all OTHER remaining weight
 * (including unallocated weight) earns `othersExpectedPercent`. This is an estimate.
 */
export function requiredForAssessment(
  target: number, earned: number, remainingWeight: number,
  focus: { weight: number; maxScore: number }, othersExpectedPercent: number
): RequiredForAssessment {
  assertTarget(target);
  if (!Number.isFinite(othersExpectedPercent) || othersExpectedPercent < 0 || othersExpectedPercent > 100)
    throw new RangeError("Expected percentage must be between 0 and 100");
  const otherWeight = Math.max(0, remainingWeight - focus.weight);
  const needed = target - earned - (otherWeight * othersExpectedPercent) / 100;
  const maxPossible = earned + (otherWeight * othersExpectedPercent) / 100 + focus.weight;
  if (needed <= EPS) return { status: "achieved", requiredAverage: 0, requiredPercent: 0, requiredScore: 0, maxPossible };
  const pct = (needed / focus.weight) * 100;
  const impossible = pct > 100 + EPS;
  return {
    status: impossible ? "impossible" : "achievable",
    requiredAverage: pct, requiredPercent: pct,
    requiredScore: impossible ? null : (pct / 100) * focus.maxScore, maxPossible,
  };
}

export type Scenario = { target: number } & ReverseResult;
export function scenarios(targets: number[], earned: number, remainingWeight: number): Scenario[] {
  return [...new Set(targets)].sort((a, b) => a - b).map((t) => ({ target: t, ...requiredAverage(t, earned, remainingWeight) }));
}
