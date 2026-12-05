"use client";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateCourseSettings } from "@/app/actions/courses";
import { requiredAverage, requiredForAssessment, round2, scenarios, type ReverseResult } from "@/lib/calc/grade";
import { boundaryFor, type Boundary } from "@/lib/calc/grading";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Pending = { id: string; name: string; weight: number; maxScore: number };
type Props = { courseId: string; earned: number; remainingWeight: number; pending: Pending[]; boundaries: Boundary[]; initialTarget: number | null; currentAverage: number | null };

const STATUS = {
  achieved: { label: "Already secured", cls: "border-success/40 bg-success/10 text-success" },
  achievable: { label: "Achievable", cls: "border-accent/40 bg-accent/10 text-accent" },
  impossible: { label: "Not achievable", cls: "border-danger/40 bg-danger/10 text-danger" },
} as const;

const parse = (s: string) => (s.trim() === "" ? NaN : Number(s));

export function ReverseCalculator({ courseId, earned, remainingWeight, pending, boundaries, initialTarget, currentAverage }: Props) {
  const [target, setTarget] = useState(initialTarget != null ? String(initialTarget) : "");
  const [focusId, setFocusId] = useState(pending[pending.length - 1]?.id ?? "");
  const [others, setOthers] = useState(currentAverage != null ? String(Math.round(currentAverage)) : "0");
  const [saving, start] = useTransition();

  const t = parse(target);
  const valid = Number.isFinite(t) && t >= 0 && t <= 100;
  const result: ReverseResult | null = useMemo(() => (valid ? requiredAverage(t, earned, remainingWeight) : null), [valid, t, earned, remainingWeight]);
  const focus = pending.find((p) => p.id === focusId);
  const o = parse(others);
  const specific = useMemo(() => (valid && focus && o >= 0 && o <= 100 ? requiredForAssessment(t, earned, remainingWeight, focus, o) : null), [valid, t, focus, o, earned, remainingWeight]);

  const targets = boundaries.length ? boundaries.map((b) => b.minPercent).filter((m) => m > 0) : [50, 60, 70, 80, 90];
  const rows = useMemo(() => scenarios(targets, earned, remainingWeight), [targets.join(","), earned, remainingWeight]); // eslint-disable-line react-hooks/exhaustive-deps
  const letterFor = (p: number) => boundaryFor(boundaries, p)?.letter;

  const save = () => start(async () => {
    const r = await updateCourseSettings(courseId, { targetPercent: valid ? t : null });
    r.ok ? toast.success("Target saved for this course") : toast.error(r.error);
  });

  return (
    <Card>
      <CardHeader><CardTitle>Reverse calculator: what do I need?</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-40">
            <label htmlFor="target" className="text-sm font-medium">Target course %</label>
            <Input id="target" type="number" step="any" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} aria-invalid={target !== "" && !valid} />
          </div>
          <Button variant="outline" onClick={save} disabled={saving || !valid}>{saving ? "Saving..." : "Save as course target"}</Button>
        </div>
        {target !== "" && !valid && <p role="alert" className="text-sm text-danger">Enter a target between 0 and 100.</p>}

        {result && (
          <div className={cn("rounded-md border p-4", STATUS[result.status].cls)} aria-live="polite">
            <p className="font-semibold">{STATUS[result.status].label}</p>
            <p className="mt-1 text-sm text-foreground">
              {result.status === "achieved" && `Your current ${round2(earned)}% already meets ${round2(t)}%, even if you score nothing more.`}
              {result.status === "achievable" && `Average ${round2(result.requiredAverage!)}% across the remaining ${round2(remainingWeight)}% of the course.`}
              {result.status === "impossible" && (remainingWeight <= 0
                ? `Nothing is left to earn, so the final result stays at ${round2(earned)}%.`
                : `Even full marks on everything left would give ${round2(result.maxPossible)}%. Your highest possible result is ${round2(result.maxPossible)}%${letterFor(result.maxPossible) ? ` (${letterFor(result.maxPossible)})` : ""}.`)}
            </p>
          </div>
        )}

        {valid && pending.length > 0 && (
          <div className="space-y-3 rounded-md border border-border p-4">
            <p className="text-sm font-medium">Score needed on one remaining assessment</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label htmlFor="focus" className="text-sm text-muted-foreground">Assessment</label>
                <Select id="focus" value={focusId} onChange={(e) => setFocusId(e.target.value)}>{pending.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.weight}%)</option>)}</Select></div>
              <div><label htmlFor="others" className="text-sm text-muted-foreground">Expected % on all other remaining work</label>
                <Input id="others" type="number" step="any" inputMode="decimal" value={others} onChange={(e) => setOthers(e.target.value)} /></div>
            </div>
            {specific && focus && (
              <p className="text-sm" aria-live="polite">
                {specific.status === "achieved" && "You already meet this target regardless of this assessment."}
                {specific.status === "achievable" && <>You need <strong>{round2(specific.requiredScore!)} / {focus.maxScore}</strong> ({round2(specific.requiredPercent!)}%) on {focus.name}.</>}
                {specific.status === "impossible" && <span className="text-danger">Not achievable on {focus.name} alone with those expectations. Even full marks reach {round2(specific.maxPossible)}%.</span>}
              </p>
            )}
            <p className="text-xs text-muted-foreground">This is an estimate. It depends on the score you expect on the other remaining work.</p>
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-medium">Other target scenarios</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[22rem] text-sm">
              <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 font-medium">Target</th><th className="py-2 font-medium">Needed on remaining work</th><th className="py-2 font-medium">Status</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.target} className="border-b border-border last:border-0">
                    <td className="py-2 tabular-nums">{r.target}%{letterFor(r.target) && <span className="ml-2 text-muted-foreground">{letterFor(r.target)}</span>}</td>
                    <td className="py-2 tabular-nums">{r.status === "impossible" ? "—" : `${round2(r.requiredAverage!)}%`}</td>
                    <td className={cn("py-2", r.status === "impossible" ? "text-danger" : r.status === "achieved" ? "text-success" : "text-foreground")}>{STATUS[r.status].label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
