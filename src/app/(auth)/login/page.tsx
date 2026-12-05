import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
export const metadata = { title: "Log in" };
export default function Page() {
  return (
    <AuthCard title="Welcome back" subtitle="Log in to see your grades and plans." footer={<>New to GradePilot? <Link href="/register" className="text-accent hover:underline">Create an account</Link></>}>
      <Suspense><LoginForm /></Suspense>
    </AuthCard>
  );
}
