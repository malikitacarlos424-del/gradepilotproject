"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCourse } from "@/app/actions/courses";
import { deleteSemester, renameSemester } from "@/app/actions/gpa";
import { semesterSchema } from "@/lib/validations/grading";
import type { SemesterRow } from "@/lib/data/gpa";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/dashboard/empty-state";
import { CourseForm, type EditableCourse } from "./course-form";

type Tone = "success" | "warning" | "danger";
export type CourseCard = EditableCourse & {
  letter: string | null; earned: number; performance: number | null; remainingWeight: number; maxPossible: number;
  items: { name: string; percent: number; tone: Tone }[]; upcoming: { name: string; due: string }[];
};
export type Group = { semester: SemesterRow; courses: CourseCard[] };
type Modal =
  | { t: "add"; semesterId?: string } | { t: "edit"; course: CourseCard } | { t: "delCourse"; course: CourseCard }
  | { t: "rename"; sem: SemesterRow } | { t: "delSem"; sem: SemesterRow; count: number } | null;

const BAR = { success: "bg-success", warning: "bg-warning", danger: "bg-danger" } as const;
const r1 = (n: number) => Math.round(n * 10) / 10;

export function CoursesView({ groups }: { groups: Group[] }) {
  const [modal, setModal] = useState<Modal>(null);
  const close = () => setModal(null);
  return (
    <div className="space-y-8">
      {groups.length === 0 && (
        <div className="space-y-3"><EmptyState title="No courses yet" body="Add your first course to start tracking grades, targets and deadlines." />
          <div className="text-center"><Button onClick={() => setModal({ t: "add" })}><Plus className="h-4 w-4" />Add course</Button></div></div>
      )}
      {groups.map(({ semester: s, courses }) => (
        <section key={s.id} aria-labelledby={`sem-${s.id}`} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={`sem-${s.id}`} className="text-lg font-semibold">{s.name}{s.isCurrent && <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">Current</span>}</h2>
            <div className="flex gap-1">
              <Button size="sm" onClick={() => setModal({ t: "add", semesterId: s.id })}><Plus className="h-4 w-4" />Add course</Button>
              <Button size="sm" variant="ghost" aria-label={`Rename ${s.name}`} onClick={() => setModal({ t: "rename", sem: s })}><Pencil className="h-3.5 w-3.5" /></Button>
              <Button size="sm" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => setModal({ t: "delSem", sem: s, count: courses.length })}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button>
            </div>
          </div>
          {courses.length === 0 ? <EmptyState title="No courses in this semester" body="Add a course to this semester." /> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {courses.map((c) => (
                <Card key={c.id}><CardContent className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0"><p className="font-semibold">{c.code}</p><p className="truncate text-sm text-muted-foreground">{c.title}</p></div>
                    <div className="flex shrink-0">
                      <Button size="sm" variant="ghost" aria-label={`Edit ${c.code}`} onClick={() => setModal({ t: "edit", course: c })}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button size="sm" variant="ghost" aria-label={`Delete ${c.code}`} onClick={() => setModal({ t: "delCourse", course: c })}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-sm">
                    <div><dt className="text-xs text-muted-foreground">Credits</dt><dd className="font-medium tabular-nums">{c.credits}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Current</dt><dd className="font-medium tabular-nums">{r1(c.earned)}%</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Target</dt><dd className="font-medium tabular-nums">{c.targetPercent === null ? "—" : `${c.targetPercent}%`}</dd></div>
                  </dl>
                  <p className="text-xs text-muted-foreground">{c.letter ? `Final grade ${c.letter}` : "Not graded yet"}{c.lecturerName ? ` · ${c.lecturerName}` : ""}</p>
                  {c.items.length > 0 ? (
                    <div className="flex h-12 items-end gap-1" role="img" aria-label={`Scores: ${c.items.map((i) => `${i.name} ${Math.round(i.percent)}%`).join(", ")}`}>
                      {c.items.map((i, k) => <div key={k} className={`flex-1 rounded-t ${BAR[i.tone]}`} style={{ height: `${Math.max(6, i.percent)}%` }} title={`${i.name}: ${r1(i.percent)}%`} />)}
                    </div>
                  ) : <p className="text-xs text-muted-foreground">No scores yet</p>}
                  {c.upcoming.length > 0 && (
                    <ul className="space-y-1 border-t border-border pt-2 text-xs">
                      {c.upcoming.map((u, k) => <li key={k} className="flex justify-between gap-2"><span className="truncate">{u.name}</span><time className="shrink-0 text-muted-foreground" dateTime={u.due}>{format(new Date(u.due), "d MMM")}</time></li>)}
                    </ul>
                  )}
                  <Link href={`/calculator?course=${c.id}`} className="inline-block text-sm text-accent hover:underline">Open in grade calculator</Link>
                </CardContent></Card>
              ))}
            </div>
          )}
        </section>
      ))}

      <Dialog open={modal?.t === "add"} onClose={close} title="Add course">{modal?.t === "add" && <CourseForm semesterId={modal.semesterId} onDone={close} />}</Dialog>
      <Dialog open={modal?.t === "edit"} onClose={close} title="Edit course">{modal?.t === "edit" && <CourseForm course={modal.course} onDone={close} />}</Dialog>
      <Dialog open={modal?.t === "rename"} onClose={close} title="Rename semester">{modal?.t === "rename" && <RenameForm sem={modal.sem} onDone={close} />}</Dialog>
      <Dialog open={modal?.t === "delCourse"} onClose={close} title="Delete course">
        {modal?.t === "delCourse" && <Confirm onDone={close} run={() => deleteCourse(modal.course.id)} done={`${modal.course.code} deleted`}
          text={`Delete ${modal.course.code} and all of its assessments and scores? This cannot be undone.`} />}
      </Dialog>
      <Dialog open={modal?.t === "delSem"} onClose={close} title="Delete semester">
        {modal?.t === "delSem" && <Confirm onDone={close} run={() => deleteSemester(modal.sem.id)} done={`${modal.sem.name} deleted`}
          text={`Delete ${modal.sem.name}${modal.count ? ` and its ${modal.count} course${modal.count > 1 ? "s" : ""}, with all assessments and scores` : ""}? This also changes your CGPA and cannot be undone.`} />}
      </Dialog>
    </div>
  );
}

function Confirm({ text, run, done, onDone }: { text: string; run: () => Promise<{ ok: boolean; error?: string }>; done: string; onDone: () => void }) {
  const [pending, start] = useTransition();
  const go = () => start(async () => { const r = await run(); if (!r.ok) { toast.error(r.error ?? "Something went wrong"); return; } toast.success(done); onDone(); });
  return (
    <div className="space-y-4">
      <p className="text-sm">{text}</p>
      <div className="flex justify-end gap-2"><Button variant="outline" onClick={onDone}>Cancel</Button><Button variant="danger" onClick={go} disabled={pending}>{pending ? "Deleting..." : "Delete"}</Button></div>
    </div>
  );
}

function RenameForm({ sem, onDone }: { sem: SemesterRow; onDone: () => void }) {
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<{ name: string }>({ resolver: zodResolver(semesterSchema), defaultValues: { name: sem.name } });
  const submit = (v: { name: string }) => start(async () => { const r = await renameSemester(sem.id, v); if (!r.ok) { toast.error(r.error); return; } toast.success("Semester renamed"); onDone(); });
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <Field id="rName" label="Name" error={errors.name?.message}><Input id="rName" {...register("name")} /></Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save"}</Button></div>
    </form>
  );
}
