"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { courseSchema, type CourseInput } from "@/lib/validations/course";
import { createCourse } from "@/app/actions/courses";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type CourseOpt = { id: string; code: string; title: string };
const numOrNull = (v: string) => (v === "" ? null : Number(v));

export function CourseSwitcher({ courses, selectedId }: { courses: CourseOpt[]; selectedId?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CourseInput>({
    resolver: zodResolver(courseSchema), defaultValues: { targetPercent: null },
  });

  const onSubmit = (v: CourseInput) => start(async () => {
    const res = await createCourse(v);
    if (!res.ok) { toast.error(res.error); return; }
    toast.success(`${v.code} added`);
    setOpen(false); reset();
    router.push(`/calculator?course=${res.id}`);
  });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {courses.length > 0 && (
        <Select aria-label="Course" className="w-full sm:w-72" value={selectedId} onChange={(e) => router.push(`/calculator?course=${e.target.value}`)}>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}
        </Select>
      )}
      <Button variant={courses.length ? "outline" : "default"} onClick={() => setOpen(true)}><Plus className="h-4 w-4" />New course</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="New course">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="code" label="Course code" error={errors.code?.message}><Input id="code" placeholder="CSC201" {...register("code")} /></Field>
            <Field id="creditHours" label="Credit hours" error={errors.creditHours?.message}><Input id="creditHours" type="number" step="0.5" inputMode="decimal" {...register("creditHours", { valueAsNumber: true })} /></Field>
          </div>
          <Field id="title" label="Course title" error={errors.title?.message}><Input id="title" {...register("title")} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="lecturerName" label="Lecturer (optional)" error={errors.lecturerName?.message}><Input id="lecturerName" {...register("lecturerName")} /></Field>
            <Field id="targetPercent" label="Target % (optional)" error={errors.targetPercent?.message}><Input id="targetPercent" type="number" step="any" inputMode="decimal" {...register("targetPercent", { setValueAs: numOrNull })} /></Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Create course"}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
