/**
 * Pure analytics. Everything here is derived from recorded data; nothing is guessed.
 * Insights only appear when there is enough data to support them.
 */
import { requiredAverage, summarizeCourse, validateAssessment, EPS } from "./grade";
import type { Boundary } from "./grading";
import { typeLabel } from "../constants";

export type AssessmentRecord = { id: string; courseId: string; name: string; type: string; weight: number; maxScore: number; score: number | null; at: string; due?: string | null };
export type CourseInfo = { id: string; code: string; title: string; credits: number; semesterId: string; missingAsZero: boolean; targetPercent: number | null };
export type CourseAnalytics = CourseInfo & {
  earned: number; performance: number | null; gradedCount: number; maxPossible: number; remainingWeight: number;
};

const isGraded = (a: AssessmentRecord) => a.score !== null && validateAssessment(a) === null;
const pct = (a: AssessmentRecord) => ((a.score as number) / a.maxScore) * 100;

export function analyzeCourses(courses: CourseInfo[], assessments: AssessmentRecord[]): CourseAnalytics[] {
  return courses.map((c) => {
    const list = assessments.filter((a) => a.courseId === c.id);
    const s = summarizeCourse(list, { missingAsZero: c.missingAsZero });
    return { ...c, earned: s.earned, performance: s.performanceSoFar, gradedCount: list.filter(isGraded).length, maxPossible: s.maxPossible, remainingWeight: s.remainingWeight };
  });
}

/** Credit-weighted average % on graded work across courses; null when nothing is graded. */
export function academicAverage(courses: CourseAnalytics[]): number | null {
  const used = courses.filter((c) => c.performance !== null && c.credits > 0);
  const credits = used.reduce((s, c) => s + c.credits, 0);
  return credits > EPS ? used.reduce((s, c) => s + c.credits * (c.performance as number), 0) / credits : null;
}

export function semesterAverages(semesters: { id: string; name: string }[], courses: CourseAnalytics[]) {
  return semesters.map((s) => ({ id: s.id, name: s.name, average: academicAverage(courses.filter((c) => c.semesterId === s.id)) }));
}

/** Weight-adjusted average % per assessment type, graded work only. */
export function performanceByType(assessments: AssessmentRecord[]) {
  const map = new Map<string, { earned: number; weight: number; count: number }>();
  for (const a of assessments.filter(isGraded)) {
    const m = map.get(a.type) ?? { earned: 0, weight: 0, count: 0 };
    m.earned += (pct(a) / 100) * a.weight; m.weight += a.weight; m.count += 1;
    map.set(a.type, m);
  }
  return [...map].map(([type, m]) => ({ type, label: typeLabel(type), percent: (m.earned / m.weight) * 100, count: m.count }));
}

export type Trend = { direction: "improving" | "declining" | "stable"; change: number; n: number };
/** Compares the average of the first half with the last half of chronological percentages. Needs 4+ points. */
export function trendOf(percents: number[], threshold = 3): Trend | null {
  const n = percents.length;
  if (n < 4) return null;
  const half = Math.floor(n / 2);
  const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
  const change = mean(percents.slice(n - half)) - mean(percents.slice(0, half));
  return { direction: Math.abs(change) < threshold ? "stable" : change > 0 ? "improving" : "declining", change, n };
}

/** green = strong, orange = passing but weaker, red = failing, judged against the user's own grading system. */
export function performanceTone(boundaries: Boundary[], percent: number): "success" | "warning" | "danger" {
  if (!boundaries.length) return percent >= 70 ? "success" : percent >= 50 ? "warning" : "danger";
  const max = Math.max(...boundaries.map((b) => b.gradePoints));
  const hit = [...boundaries].sort((a, b) => b.minPercent - a.minPercent).find((b) => percent + EPS >= b.minPercent);
  if (!hit || hit.gradePoints <= 0) return "danger";
  return hit.gradePoints >= 0.75 * max ? "success" : "warning";
}

export type Insight = { tone: "success" | "warning" | "danger" | "info"; text: string };
const r1 = (n: number) => Math.round(n * 10) / 10;

export function buildInsights(i: {
  courses: CourseAnalytics[]; typePerf: ReturnType<typeof performanceByType>;
  semesterGpas: { name: string; gpa: number }[]; trend: Trend | null;
}): Insight[] {
  const out: Insight[] = [];

  for (const c of i.courses) {
    if (c.targetPercent === null || c.gradedCount === 0) continue;
    const r = requiredAverage(c.targetPercent, c.earned, c.remainingWeight);
    if (r.status === "impossible") out.push({ tone: "danger", text: `${c.code}: the ${c.targetPercent}% target can no longer be reached. The highest possible result is ${r1(r.maxPossible)}%.` });
    else if (r.status === "achievable" && r.requiredAverage! > 85) out.push({ tone: "warning", text: `${c.code}: you need an average of ${r1(r.requiredAverage!)}% on the remaining work to reach ${c.targetPercent}%.` });
    else if (r.status === "achieved") out.push({ tone: "success", text: `${c.code}: your ${c.targetPercent}% target is already secured.` });
  }

  const scored = i.courses.filter((c) => c.performance !== null);
  if (scored.length >= 2) {
    const sorted = [...scored].sort((a, b) => (b.performance as number) - (a.performance as number));
    const best = sorted[0], worst = sorted[sorted.length - 1];
    if ((best.performance as number) - (worst.performance as number) >= 5)
      out.push({ tone: "info", text: `Strongest course: ${best.code} at ${r1(best.performance as number)}%. Weakest: ${worst.code} at ${r1(worst.performance as number)}%.` });
  }

  const types = i.typePerf.filter((t) => t.count >= 2);
  if (types.length >= 2) {
    const s = [...types].sort((a, b) => b.percent - a.percent);
    if (s[0].percent - s[s.length - 1].percent >= 5)
      out.push({ tone: "info", text: `You score highest on ${s[0].label.toLowerCase()} (${r1(s[0].percent)}%) and lowest on ${s[s.length - 1].label.toLowerCase()} (${r1(s[s.length - 1].percent)}%).` });
  }

  if (i.semesterGpas.length >= 2) {
    const [prev, last] = i.semesterGpas.slice(-2);
    const d = last.gpa - prev.gpa;
    if (d >= 0.05) out.push({ tone: "success", text: `Your GPA rose from ${prev.gpa.toFixed(2)} to ${last.gpa.toFixed(2)} in ${last.name}.` });
    else if (d <= -0.05) out.push({ tone: "warning", text: `Your GPA fell from ${prev.gpa.toFixed(2)} to ${last.gpa.toFixed(2)} in ${last.name}.` });
    else out.push({ tone: "info", text: `Your GPA held steady at about ${last.gpa.toFixed(2)} in ${last.name}.` });
  }

  if (i.trend) {
    const t = i.trend;
    if (t.direction === "improving") out.push({ tone: "success", text: `Your scores are trending up: the later half of your ${t.n} graded assessments averages ${r1(t.change)} points higher than the earlier half.` });
    else if (t.direction === "declining") out.push({ tone: "warning", text: `Your scores are trending down: the later half of your ${t.n} graded assessments averages ${r1(Math.abs(t.change))} points lower than the earlier half.` });
    else out.push({ tone: "info", text: `Your scores are steady across your ${t.n} graded assessments.` });
  }

  const order = { danger: 0, warning: 1, success: 2, info: 3 } as const;
  return out.sort((a, b) => order[a.tone] - order[b.tone]).slice(0, 8);
}
