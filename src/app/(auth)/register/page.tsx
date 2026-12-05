import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
export const metadata = { title: "Create account" };
export default function Page() {
  return (
    <AuthCard title="Create your account" subtitle="Track grades, GPA and study time in one place." footer={<>Already registered? <Link href="/login" className="text-accent hover:underline">Log in</Link></>}>
      <RegisterForm />
    </AuthCard>
  );
}
