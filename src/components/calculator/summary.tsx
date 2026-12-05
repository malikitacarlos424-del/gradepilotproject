"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { updateCourseSettings } from "@/app/actions/courses";
import { round2, type CourseSummary } from "@/lib/calc/grade";

export function Summary({ courseId, summary, letter, missingAsZero, target }: { courseId: string; summary: CourseSummary; letter: string | null; missingAsZero: boolean; target: number | null }) {
  const [pending, start] = useTransition();
  const toggle = (v: boolean) => start(async () => { const r = await updateCourseSettings(courseId, { missingAsZero: v }); if (!r.ok) toast.error(r.error); });
  const s = summary;
  const tone = target == null ? "default" : s.earned >= target ? "success" : s.maxPossible < target ? "danger" : "warning";
  return (
    <div className="space-y-4">
      {s.weightExceeded && <Banner tone="danger">Assessment weights total {round2(s.totalWeight)}%, which is over 100%. Reduce a weight to get accurate results.</Banner>}
      {!s.weightExceeded && !s.isComplete && s.totalWeight > 0 && <Banner tone="warning">Only {round2(s.totalWeight)}% of the course is assigned. {round2(s.unallocatedWeight)}% is still unassigned and counts as unearned.</Banner>}
      {s.issues.map((i) => <Banner key={i} tone="danger">{i} (excluded from results)</Banner>)}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Current weighted score" value={`${round2(s.earned)}%`} hint={letter ? `Letter grade so far: ${letter}` : undefined} tone={tone} />
        <StatCard label="Performance on graded work" value={s.performanceSoFar === null ? "—" : `${round2(s.performanceSoFar)}%`} hint={s.performanceSoFar === null ? "No scores entered yet" : `Across ${round2(s.gradedWeight)}% of the course`} />
        <StatCard label="Remaining weight" value={`${round2(s.remainingWeight)}%`} hint="Still to be earned" />
        <StatCard label="Highest possible" value={`${round2(s.maxPossible)}%`} hint="If every remaining mark is earned" />
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-0.5" checked={missingAsZero} disabled={pending} onChange={(e) => toggle(e.target.checked)} />
        <span>Count assessments without a score as zero. <span className="text-muted-foreground">Off by default, so work you have not done yet does not lower your grade.</span></span>
      </label>
    </div>
  );
}

function Banner({ tone, children }: { tone: "warning" | "danger"; children: React.ReactNode }) {
  const cls = tone === "danger" ? "border-danger/40 bg-danger/10 text-danger" : "border-warning/40 bg-warning/10 text-warning";
  return <div role="alert" className={`flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${cls}`}><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{children}</div>;
}
