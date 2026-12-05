"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { login } from "@/app/actions/auth";
import { useAuthSubmit } from "./use-auth-form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const next = useSearchParams().get("next") ?? "/dashboard";
  const { register, handleSubmit, formState: { errors } } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });
  const { pending, submit } = useAuthSubmit((v: LoginInput) => login(v, next));
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <Field id="email" label="Email" error={errors.email?.message}><Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} /></Field>
      <Field id="password" label="Password" error={errors.password?.message}><Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register("password")} /></Field>
      <div className="text-right"><Link href="/forgot-password" className="text-sm text-accent hover:underline">Forgot password?</Link></div>
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Logging in..." : "Log in"}</Button>
    </form>
  );
}
