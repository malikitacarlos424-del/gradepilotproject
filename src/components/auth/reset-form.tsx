"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { updatePassword } from "@/app/actions/auth";
import { useAuthSubmit } from "./use-auth-form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type V = { password: string; confirmPassword: string };
export function ResetForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<V>({ resolver: zodResolver(resetPasswordSchema) });
  const { pending, submit } = useAuthSubmit((v: V) => updatePassword(v));
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <Field id="password" label="New password" error={errors.password?.message}><Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} /></Field>
      <Field id="confirmPassword" label="Confirm new password" error={errors.confirmPassword?.message}><Input id="confirmPassword" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register("confirmPassword")} /></Field>
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving..." : "Save new password"}</Button>
    </form>
  );
}
