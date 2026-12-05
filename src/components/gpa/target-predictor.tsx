"use client";
import { useMemo, useState } from "react";
import { predictTarget, lowestLetterAtLeast, type TargetResult } from "@/lib/calc/gpa";
import { round2 } from "@/lib/calc/grade";
import type { Boundary } from "@/lib/calc/grading";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const parse = (s: string) => (s.trim() === "" ? NaN : Number(s));
const STATUS = {
  achieved: ["Already secured", "border-success/40 bg-success/10 text-success"],
  achievable: ["Achievable", "border-accent/40 bg-accent/10 text-accent"],
  impossible: ["Not mathematically possible", "border-danger/40 bg-danger/10 text-danger"],
} as const;

export function TargetPredictor({ boundaries, defaultCgpa, defaultCredits }: { boundaries: Boundary[]; defaultCgpa: number | null; defaultCredits: number }) {
  const maxPoints = boundaries.length ? Math.max(...boundaries.map((b) => b.gradePoints)) : 4;
  const minPoints = boundaries.length ? Math.min(...boundaries.map((b) => b.gradePoints)) : 0;
  const [cgpa, setCgpa] = useState(defaultCgpa === null ? "" : String(round2(defaultCgpa)));
  const [done, setDone] = useState(defaultCredits ? String(round2(defaultCredits)) : "");
  const [left, setLeft] = useState("");
  const [target, setTarget] = useState("");

  const outcome = useMemo((): { result?: TargetResult; error?: string } => {
    if ([cgpa, done, left, target].some((v) => v.trim() === "")) return {};
    try {
      return { result: predictTarget({ currentCgpa: parse(cgpa), completedCredits: parse(done), remainingCredits: parse(left), targetCgpa: parse(target), maxPoints, minPoints }) };
    } catch (e) { return { error: (e as Error).message }; }
  }, [cgpa, done, left, target, maxPoints, minPoints]);

  const r = outcome.result;
  const noneLeft = parse(left) === 0;
  const letter = r?.requiredGpa != null ? lowestLetterAtLeast(boundaries, r.requiredGpa) : null;

  return (
    <Card>
      <CardHeader><CardTitle>GPA target predictor</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pCgpa" label={`Current CGPA (0 to ${maxPoints})`}><Input id="pCgpa" type="number" step="any" inputMode="decimal" value={cgpa} onChange={(e) => setCgpa(e.target.value)} /></Field>
          <Field id="pDone" label="Completed credit hours"><Input id="pDone" type="number" step="any" inputMode="decimal" value={done} onChange={(e) => setDone(e.target.value)} /></Field>
          <Field id="pLeft" label="Remaining credit hours"><Input id="pLeft" type="number" step="any" inputMode="decimal" value={left} onChange={(e) => setLeft(e.target.value)} /></Field>
          <Field id="pTarget" label="Desired graduation CGPA"><Input id="pTarget" type="number" step="any" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
        </div>
        {outcome.error && <p role="alert" className="text-sm text-danger">{outcome.error}</p>}
        {r && (
          <div className={cn("rounded-md border p-4", STATUS[r.status][1])} aria-live="polite">
            <p className="font-semibold">{STATUS[r.status][0]}</p>
            <div className="mt-1 space-y-1 text-sm text-foreground">
              {r.status === "achievable" && <p>You need an average GPA of <strong>{round2(r.requiredGpa!).toFixed(2)}</strong> across your remaining {round2(parse(left))} credit hours{letter ? `, which is roughly a ${letter} average or better` : ""}.</p>}
              {r.status === "achieved" && <p>Your current CGPA already meets this target, even if every remaining course earned the lowest grade.</p>}
              {r.status === "impossible" && (noneLeft
                ? <p>No credit hours remain, so your CGPA stays at {round2(parse(cgpa)).toFixed(2)}.</p>
                : <p>Even top grades in every remaining course would not reach {round2(parse(target)).toFixed(2)}. The highest CGPA you can still reach is <strong>{round2(r.highestCgpa).toFixed(2)}</strong>.</p>)}
              {r.status !== "impossible" && !noneLeft && <p className="text-muted-foreground">Range still possible: {round2(r.lowestCgpa).toFixed(2)} to {round2(r.highestCgpa).toFixed(2)}.</p>}
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">This is an estimate. It assumes you earn the same average GPA across every remaining credit hour, and it uses the highest and lowest grade points in your grading system.</p>
      </CardContent>
    </Card>
  );
}
