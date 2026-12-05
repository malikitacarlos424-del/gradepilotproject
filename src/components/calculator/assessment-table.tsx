"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteAssessment } from "@/app/actions/assessments";
import { contribution, round2, validateAssessment } from "@/lib/calc/grade";
import { typeLabel } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { AssessmentForm, type EditableAssessment } from "./assessment-form";

export function AssessmentTable({ courseId, items, totalWeight }: { courseId: string; items: EditableAssessment[]; totalWeight: number }) {
  const [editing, setEditing] = useState<EditableAssessment | "new" | null>(null);
  const [, start] = useTransition();
  const othersWeight = (id?: string) => items.filter((i) => i.id !== id).reduce((s, i) => s + i.weight, 0);
  const remove = (a: EditableAssessment) => {
    if (!window.confirm(`Delete "${a.name}"?`)) return;
    start(async () => { const r = await deleteAssessment(a.id); r.ok ? toast.success("Assessment deleted") : toast.error(r.error); });
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Assessments <span className="ml-2 font-normal text-muted-foreground">{+totalWeight.toFixed(2)}% of 100% assigned</span></CardTitle>
        <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-4 w-4" />Add</Button>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? <EmptyState title="No assessments yet" body="Add quizzes, assignments, exams and anything else that counts toward this course." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead><tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Assessment</th><th className="py-2 pr-3 font-medium">Score</th>
                <th className="py-2 pr-3 text-right font-medium">Weight</th><th className="py-2 pr-3 text-right font-medium">Contribution</th><th className="w-20" />
              </tr></thead>
              <tbody>
                {items.map((a) => {
                  const bad = validateAssessment(a);
                  const c = bad ? null : contribution(a);
                  return (
                    <tr key={a.id} className="border-b border-border last:border-0">
                      <td className="py-2 pr-3"><p className="font-medium">{a.name}</p><p className="text-xs text-muted-foreground">{typeLabel(a.type)}</p></td>
                      <td className="py-2 pr-3 tabular-nums">{a.score === null ? <span className="text-muted-foreground">Not taken</span> : `${a.score} / ${a.maxScore}`}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{a.weight}%</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{c === null ? "—" : `${round2(c)} / ${a.weight}`}</td>
                      <td className="py-2 text-right">
                        <Button variant="ghost" size="sm" aria-label={`Edit ${a.name}`} onClick={() => setEditing(a)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="sm" aria-label={`Delete ${a.name}`} onClick={() => remove(a)}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add assessment" : "Edit assessment"}>
        {editing && <AssessmentForm courseId={courseId} initial={editing === "new" ? undefined : editing}
          availableWeight={100 - othersWeight(editing === "new" ? undefined : editing.id)} onDone={() => setEditing(null)} />}
      </Dialog>
    </Card>
  );
}
