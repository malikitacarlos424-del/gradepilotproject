import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotForm } from "@/components/auth/forgot-form";
export const metadata = { title: "Reset password" };
export default function Page() {
  return (
    <AuthCard title="Reset your password" subtitle="Enter your email and we will send you a reset link." footer={<Link href="/login" className="text-accent hover:underline">Back to log in</Link>}>
      <ForgotForm />
    </AuthCard>
  );
}
