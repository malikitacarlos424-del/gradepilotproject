import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetForm } from "@/components/auth/reset-form";
export const metadata = { title: "Choose a new password" };
export default function Page() {
  return (
    <AuthCard title="Choose a new password" subtitle="Use at least 8 characters with a letter and a number." footer={<Link href="/login" className="text-accent hover:underline">Back to log in</Link>}>
      <ResetForm />
    </AuthCard>
  );
}
