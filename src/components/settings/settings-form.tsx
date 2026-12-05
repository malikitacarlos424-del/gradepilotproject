"use client";
import Link from "next/link";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { profileSchema, type ProfileValues } from "@/lib/validations/settings";
import { updateProfile } from "@/app/actions/settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

const NOTIFY = [
  ["notifyExams", "Upcoming examinations"], ["notifyDeadlines", "Assignment and task deadlines"],
  ["notifySessions", "Study sessions"], ["notifyGoals", "Academic goals"],
] as const;

export function SettingsForm({ email, defaults }: { email: string; defaults: ProfileValues }) {
  const [pending, start] = useTransition();
  const { setTheme } = useTheme();
  const { register, handleSubmit, formState: { errors, isDirty } } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: defaults });
  const submit = (v: ProfileValues) => start(async () => {
    const r = await updateProfile(v);
    if (!r.ok) { toast.error(r.error); return; }
    setTheme(v.theme);
    toast.success(r.message ?? "Saved");
  });
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6" noValidate>
      <Card><CardHeader><CardTitle>Personal information</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
        <Field id="sName" label="Full name" error={errors.fullName?.message}><Input id="sName" autoComplete="name" {...register("fullName")} /></Field>
        <Field id="sEmail" label="Email"><Input id="sEmail" value={email} readOnly disabled /></Field>
      </CardContent></Card>

      <Card><CardHeader><CardTitle>University</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
        <Field id="sUni" label="University" error={errors.universityName?.message}><Input id="sUni" {...register("universityName")} /></Field>
        <Field id="sDept" label="Department" error={errors.department?.message}><Input id="sDept" {...register("department")} /></Field>
        <Field id="sProg" label="Programme" error={errors.programme?.message}><Input id="sProg" {...register("programme")} /></Field>
        <Field id="sYear" label="Academic year" error={errors.academicYear?.message}><Input id="sYear" placeholder="2026/2027" {...register("academicYear")} /></Field>
        <Field id="sSem" label="Current semester" error={errors.currentSemester?.message}><Input id="sSem" {...register("currentSemester")} /></Field>
        <p className="self-end text-sm text-muted-foreground">Your GPA scale and grade boundaries are edited on the <Link href="/gpa" className="text-accent hover:underline">GPA page</Link>, under Grading system.</p>
      </CardContent></Card>

      <Card><CardHeader><CardTitle>Appearance</CardTitle></CardHeader><CardContent>
        <Field id="sTheme" label="Theme"><Select id="sTheme" className="sm:w-64" {...register("theme")}><option value="system">Match my device</option><option value="light">Light</option><option value="dark">Dark</option></Select></Field>
      </CardContent></Card>

      <Card><CardHeader><CardTitle>Notifications</CardTitle></CardHeader><CardContent className="space-y-3">
        {NOTIFY.map(([key, label]) => <label key={key} className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4" {...register(key)} />{label}</label>)}
        <p className="text-xs text-muted-foreground">These choices are saved to your profile. Reminders appear on your dashboard.</p>
      </CardContent></Card>

      <div className="flex justify-end"><Button type="submit" disabled={pending || !isDirty}>{pending ? "Saving..." : "Save settings"}</Button></div>
    </form>
  );
}
