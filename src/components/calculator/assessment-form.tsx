"use client";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { assessmentSchema, type AssessmentInputForm } from "@/lib/validations/course";
import { saveAssessment } from "@/app/actions/assessments";
import { ASSESSMENT_TYPES } from "@/lib/constants";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export type EditableAssessment = { id: string; type: string; name: string; weight: number; maxScore: number; score: number | null };
const numOrNull = (v: string) => (v === "" || v == null ? null : Number(v));

export function AssessmentForm({ courseId, initial, availableWeight, onDone }: { courseId: string; initial?: EditableAssessment; availableWeight: number; onDone: () => void }) {
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<AssessmentInputForm>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: initial
      ? { type: initial.type, name: initial.name, weight: initial.weight, maxScore: initial.maxScore, score: initial.score }
      : { type: "quiz", score: null },
  });
  const onSubmit = (v: AssessmentInputForm) => start(async () => {
    const res = await saveAssessment(courseId, v, initial?.id);
    if (!res.ok) { toast.error(res.error); return; }
    toast.success(initial ? "Assessment updated" : "Assessment added");
    onDone();
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="type" label="Type"><Select id="type" {...register("type")}>{ASSESSMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</Select></Field>
        <Field id="name" label="Name" error={errors.name?.message}><Input id="name" placeholder="Quiz 1" {...register("name")} /></Field>
      </div>
      <Field id="weight" label={`Weight (%) · ${+availableWeight.toFixed(2)}% available`} error={errors.weight?.message}>
        <Input id="weight" type="number" step="any" inputMode="decimal" {...register("weight", { valueAsNumber: true })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="score" label="Score obtained (leave empty if not taken)" error={errors.score?.message}><Input id="score" type="number" step="any" inputMode="decimal" {...register("score", { setValueAs: numOrNull })} /></Field>
        <Field id="maxScore" label="Maximum score" error={errors.maxScore?.message}><Input id="maxScore" type="number" step="any" inputMode="decimal" {...register("maxScore", { valueAsNumber: true })} /></Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save assessment"}</Button>
      </div>
    </form>
  );
}
