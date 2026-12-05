import * as React from "react";
import { cn } from "@/lib/utils";
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn("h-10 w-full rounded-md border border-border bg-card px-3 text-sm placeholder:text-muted-foreground aria-[invalid=true]:border-danger", className)} {...p} />
));
Input.displayName = "Input";
