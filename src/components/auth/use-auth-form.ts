"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/actions/auth";

// Runs a server action. Redirects are handled by Next; errors and messages become toasts.
export function useAuthSubmit<T>(action: (v: T) => Promise<ActionResult>) {
  const [pending, start] = useTransition();
  const submit = (values: T) =>
    start(async () => {
      const res = await action(values);
      if (res && !res.ok) toast.error(res.error);
      else if (res?.message) toast.success(res.message);
    });
  return { pending, submit };
}
