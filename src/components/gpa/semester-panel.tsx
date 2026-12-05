"use client";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { computeCgpa, computeGpa, pointsForLetter } from "@/lib/calc/gpa";
import { round2 } from "@/lib/calc/grade";
import type { Boundary } from "@/lib/calc/grading";
import type { CourseRow, SemesterRow, Suggestion } from "@/lib/data/gpa";
import { courseSchema, type CourseInput } from "@/lib/validations/course";
import { semesterSchema } from "@/lib/validations/grading";
import { createCourse } from "@/app/actions/courses";
import { createSemester, markSemesterCurrent, setFinalLetter, setSemesterComplete } from "@/app/actions/gpa";
import { StatCard } from "@/components/dashboard/stat-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type Props = { semesters: SemesterRow[]; courses: CourseRow[]; boundaries: Boundary[]; suggestions: Record<string, Suggestion> };
const fmt = (n: number | null) => (n === null ? "—" : round2(n).toFixed(2));

export function SemesterPanel({ semesters, courses, boundaries, suggestions }: Props) {
  const [selId, setSelId] = useState(semesters.find((s) => s.isCurrent)?.id ?? semesters[semesters.length - 1]?.id ?? "");
  const [dialog, setDialog] = useState<"semester" | "course" | null>(null);
  const [, start] = useTransition();
  const sel = semesters.find((s) => s.id === selId);
  const letters = useMemo(() => [...boundaries].sort((a, b) => b.gradePoints - a.gradePoints), [boundaries]);

  const cgpa = useMemo(() => computeCgpa(
    semesters.map((s) => ({ id: s.id, courses: courses.filter((c) => c.semesterId === s.id) })), boundaries), [semesters, courses, boundaries]);
  const selResult = cgpa.semesters.find((s) => s.id === selId)?.result;
  const selCourses = courses.filter((c) => c.semesterId === selId);

  const run = (p: Promise<{ ok: boolean; error?: string }>) => start(async () => { const r = await p; if (!r.ok) toast.error(r.error ?? "Something went wrong"); });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Semester GPA" value={fmt(selResult?.gpa ?? null)} hint={sel ? sel.name : "No semester selected"} />
        <StatCard label="CGPA" value={fmt(cgpa.cgpa)} hint="Credit-weighted, all semesters" />
        <StatCard label="Credits counted" value={String(round2(cgpa.creditsCounted))} hint="Graded courses only" />
        <StatCard label="Credits awaiting a grade" value={String(round2(cgpa.creditsPending))} tone={cgpa.creditsPending > 0 ? "warning" : "default"} hint="Not in GPA or CGPA yet" />
      </div>

      {semesters.length === 0 ? (
        <div className="space-y-3">
          <EmptyState title="Add your first semester" body="Create a semester, then add its courses and grades. Add earlier semesters too so your CGPA is complete." />
          <div className="text-center"><Button onClick={() => setDialog("semester")}><Plus className="h-4 w-4" />New semester</Button></div>
        </div>
      ) : (
        <Card>
          <CardHeader className="flex-wrap gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="Semester" className="w-56" value={selId} onChange={(e) => setSelId(e.target.value)}>
                {semesters.map((s) => <option key={s.id} value={s.id}>{s.name}{s.isCurrent ? " (current)" : ""}</option>)}
              </Select>
              <Button variant="outline" size="sm" onClick={() => setDialog("semester")}><Plus className="h-4 w-4" />Semester</Button>
            </div>
            <Button size="sm" onClick={() => setDialog("course")} disabled={!sel}><Plus className="h-4 w-4" />Add course</Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {sel && (
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" checked={sel.isCurrent} disabled={sel.isCurrent} onChange={() => run(markSemesterCurrent(sel.id))} />Current semester</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={sel.isComplete} onChange={(e) => run(setSemesterComplete(sel.id, e.target.checked))} />Semester complete</label>
              </div>
            )}
            {selResult?.issues.map((i) => <p key={i} role="alert" className="text-sm text-warning">{i}</p>)}
            {selCourses.length === 0 ? <EmptyState title="No courses in this semester" body="Add a course with its credit hours, then choose its grade once you have it." /> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-sm">
                  <thead><tr className="border-b border-border text-left text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Course</th><th className="py-2 pr-3 font-medium">Credits</th>
                    <th className="py-2 pr-3 font-medium">Grade</th><th className="py-2 pr-3 text-right font-medium">Quality points</th><th className="py-2 font-medium">From calculator</th>
                  </tr></thead>
                  <tbody>
                    {selCourses.map((c) => {
                      const pts = pointsForLetter(boundaries, c.letter);
                      const sg = suggestions[c.id];
                      return (
                        <tr key={c.id} className="border-b border-border last:border-0">
                          <td className="py-2 pr-3"><p className="font-medium">{c.code}</p><p className="text-xs text-muted-foreground">{c.title}</p></td>
                          <td className="py-2 pr-3 tabular-nums">{c.credits}</td>
                          <td className="py-2 pr-3">
                            <Select aria-label={`Grade for ${c.code}`} className="h-8 w-32" value={c.letter ?? ""} onChange={(e) => run(setFinalLetter(c.id, e.target.value || null))}>
                              <option value="">Not graded</option>
                              {letters.map((b) => <option key={b.letter} value={b.letter}>{b.letter} ({b.gradePoints})</option>)}
                              {c.letter && !letters.some((b) => b.letter === c.letter) && <option value={c.letter}>{c.letter} (unknown)</option>}
                            </Select>
                          </td>
                          <td className="py-2 pr-3 text-right tabular-nums">{pts === null ? "—" : round2(pts * c.credits)}</td>
                          <td className="py-2 text-muted-foreground">
                            {sg ? (
                              <span>{round2(sg.percent)}% {sg.final ? "final" : "so far"}{sg.letter && <> · {sg.letter}{sg.letter !== c.letter && <button className="ml-2 text-accent hover:underline" onClick={() => run(setFinalLetter(c.id, sg.letter))}>Use {sg.letter}</button>}</>}</span>
                            ) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {semesters.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Semester history</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-sm">
              <thead><tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 font-medium">Semester</th><th className="py-2 text-right font-medium">Credits</th><th className="py-2 text-right font-medium">GPA</th><th className="py-2 text-right font-medium">CGPA after</th>
              </tr></thead>
              <tbody>
                {semesters.map((s) => {
                  const r = cgpa.semesters.find((x) => x.id === s.id)!;
                  return (
                    <tr key={s.id} className="border-b border-border last:border-0">
                      <td className="py-2">{s.name}{!s.isComplete && <span className="ml-2 text-xs text-muted-foreground">in progress</span>}</td>
                      <td className="py-2 text-right tabular-nums">{round2(r.result.creditsCounted)}{r.result.creditsPending > 0 && <span className="text-muted-foreground"> (+{round2(r.result.creditsPending)})</span>}</td>
                      <td className="py-2 text-right tabular-nums">{fmt(r.result.gpa)}</td>
                      <td className="py-2 text-right tabular-nums">{fmt(r.cumulativeCgpa)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialog === "semester"} onClose={() => setDialog(null)} title="New semester">
        <SemesterForm onDone={(id) => { setDialog(null); if (id) setSelId(id); }} />
      </Dialog>
      <Dialog open={dialog === "course"} onClose={() => setDialog(null)} title={`Add course${sel ? ` to ${sel.name}` : ""}`}>
        {sel && <CourseForm semesterId={sel.id} letters={letters} onDone={() => setDialog(null)} />}
      </Dialog>
    </div>
  );
}

function SemesterForm({ onDone }: { onDone: (id?: string) => void }) {
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<{ name: string }>({ resolver: zodResolver(semesterSchema) });
  const submit = (v: { name: string }) => start(async () => {
    const r = await createSemester(v);
    if (!r.ok) { toast.error(r.error); return; }
    toast.success("Semester added"); onDone(r.id);
  });
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <Field id="semName" label="Name" error={errors.name?.message}><Input id="semName" placeholder="Year 1 Semester 2" {...register("name")} /></Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => onDone()}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving..." : "Add semester"}</Button></div>
    </form>
  );
}

function CourseForm({ semesterId, letters, onDone }: { semesterId: string; letters: Boundary[]; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [letter, setLetter] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<CourseInput>({ resolver: zodResolver(courseSchema), defaultValues: { targetPercent: null } });
  const submit = (v: CourseInput) => start(async () => {
    const r = await createCourse(v, semesterId);
    if (!r.ok) { toast.error(r.error); return; }
    if (letter && r.id) { const g = await setFinalLetter(r.id, letter); if (!g.ok) toast.error(g.error); }
    toast.success(`${v.code} added`); onDone();
  });
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="cCode" label="Course code" error={errors.code?.message}><Input id="cCode" {...register("code")} /></Field>
        <Field id="cCredits" label="Credit hours" error={errors.creditHours?.message}><Input id="cCredits" type="number" step="0.5" inputMode="decimal" {...register("creditHours", { valueAsNumber: true })} /></Field>
      </div>
      <Field id="cTitle" label="Course title" error={errors.title?.message}><Input id="cTitle" {...register("title")} /></Field>
      <Field id="cGrade" label="Final grade (leave as Not graded if in progress)">
        <Select id="cGrade" value={letter} onChange={(e) => setLetter(e.target.value)}>
          <option value="">Not graded</option>{letters.map((b) => <option key={b.letter} value={b.letter}>{b.letter} ({b.gradePoints})</option>)}
        </Select>
      </Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving..." : "Add course"}</Button></div>
    </form>
  );
}
