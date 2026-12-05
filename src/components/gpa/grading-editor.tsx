"use client";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { validateBoundaries } from "@/lib/calc/grading";
import { PRESETS, SCALES, type Scale } from "@/lib/calc/presets";
import { saveGradingSystem } from "@/app/actions/gpa";
import type { Boundary } from "@/lib/calc/grading";
import type { GradingSystem } from "@/lib/data/gpa";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Row = { letter: string; min: string; max: string; points: string };
const toRows = (b: Boundary[]): Row[] => [...b].sort((x, y) => y.minPercent - x.minPercent).map((x) => ({ letter: x.letter, min: String(x.minPercent), max: String(x.maxPercent), points: String(x.gradePoints) }));
const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

export function GradingEditor({ system, boundaries }: { system: GradingSystem; boundaries: Boundary[] }) {
  const [scale, setScale] = useState<Scale>((SCALES.includes(system.scale as Scale) ? system.scale : 4) as Scale);
  const [rows, setRows] = useState<Row[]>(toRows(boundaries));
  const [pending, start] = useTransition();

  const parsed = useMemo(() => rows.map((r) => ({ letter: r.letter.trim(), minPercent: num(r.min), maxPercent: num(r.max), gradePoints: num(r.points) })), [rows]);
  const problems = useMemo(() => validateBoundaries(parsed, scale), [parsed, scale]);

  const edit = (i: number, k: keyof Row, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const loadPreset = (s: Scale) => { setScale(s); setRows(toRows(PRESETS[s])); };
  const save = () => start(async () => {
    const r = await saveGradingSystem(system.id, { scale, rows: parsed });
    if (!r.ok) toast.error(r.error); else toast.success(r.message ?? "Saved");
  });

  return (
    <Card>
      <CardHeader><CardTitle>Grading system: {system.name}</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-medium">GPA scale</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="GPA scale">
            {SCALES.map((s) => <Button key={s} size="sm" variant={scale === s ? "default" : "outline"} aria-pressed={scale === s} onClick={() => loadPreset(s)}>{s.toFixed(1)}</Button>)}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Choosing a scale loads a common starting table. Universities differ, so edit the boundaries and points to match yours.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] text-sm">
            <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-2 font-medium">Letter</th><th className="py-2 pr-2 font-medium">From %</th><th className="py-2 pr-2 font-medium">To %</th><th className="py-2 pr-2 font-medium">Grade points</th><th className="w-10" /></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="py-1 pr-2"><Input aria-label="Letter" className="h-9 w-20" value={r.letter} maxLength={4} onChange={(e) => edit(i, "letter", e.target.value)} /></td>
                  <td className="py-1 pr-2"><Input aria-label="From percent" className="h-9 w-24" type="number" step="any" value={r.min} onChange={(e) => edit(i, "min", e.target.value)} /></td>
                  <td className="py-1 pr-2"><Input aria-label="To percent" className="h-9 w-24" type="number" step="any" value={r.max} onChange={(e) => edit(i, "max", e.target.value)} /></td>
                  <td className="py-1 pr-2"><Input aria-label="Grade points" className="h-9 w-24" type="number" step="any" value={r.points} onChange={(e) => edit(i, "points", e.target.value)} /></td>
                  <td className="py-1"><Button variant="ghost" size="sm" aria-label={`Remove ${r.letter || "row"}`} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button variant="outline" size="sm" onClick={() => setRows((rs) => [...rs, { letter: "", min: "", max: "", points: "" }])}><Plus className="h-4 w-4" />Add grade</Button>
        {problems.length > 0 && <ul role="alert" className="list-disc space-y-1 pl-5 text-sm text-danger">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
        <div className="flex justify-end"><Button onClick={save} disabled={pending || problems.length > 0}>{pending ? "Saving..." : "Save grading system"}</Button></div>
      </CardContent>
    </Card>
  );
}
