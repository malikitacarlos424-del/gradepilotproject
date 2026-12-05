"use client";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { courseSchema, type CourseInput } from "@/lib/validations/course";
import { createCourse, updateCourse } from "@/app/actions/courses";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export type EditableCourse = { id: string; code: string; title: string; credits: number; lecturerName: string | null; lecturerEmail: string | null; targetPercent: number | null };
const numOrNull = (v: string) => (v === "" || v == null ? null : Number(v));

export function CourseForm({ course, semesterId, onDone }: { course?: EditableCourse; semesterId?: string; onDone: () => void }) {
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<CourseInput>({
    resolver: zodResolver(courseSchema),
    defaultValues: course
      ? { code: course.code, title: course.title, creditHours: course.credits, lecturerName: course.lecturerName ?? "", lecturerEmail: course.lecturerEmail ?? "", targetPercent: course.targetPercent }
      : { targetPercent: null },
  });
  const submit = (v: CourseInput) => start(async () => {
    const r = course ? await updateCourse(course.id, v) : await createCourse(v, semesterId);
    if (!r.ok) { toast.error(r.error); return; }
    toast.success(course ? "Course updated" : `${v.code} added`);
    onDone();
  });
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fCode" label="Course code" error={errors.code?.message}><Input id="fCode" {...register("code")} /></Field>
        <Field id="fCredits" label="Credit hours" error={errors.creditHours?.message}><Input id="fCredits" type="number" step="0.5" inputMode="decimal" {...register("creditHours", { valueAsNumber: true })} /></Field>
      </div>
      <Field id="fTitle" label="Course title" error={errors.title?.message}><Input id="fTitle" {...register("title")} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fLect" label="Lecturer (optional)" error={errors.lecturerName?.message}><Input id="fLect" {...register("lecturerName")} /></Field>
        <Field id="fEmail" label="Lecturer email (optional)" error={errors.lecturerEmail?.message}><Input id="fEmail" type="email" {...register("lecturerEmail")} /></Field>
      </div>
      <Field id="fTarget" label="Target % (optional)" error={errors.targetPercent?.message}><Input id="fTarget" type="number" step="any" inputMode="decimal" {...register("targetPercent", { setValueAs: numOrNull })} /></Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save course"}</Button></div>
    </form>
  );
}
