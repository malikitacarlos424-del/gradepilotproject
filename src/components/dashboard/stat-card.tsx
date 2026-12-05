import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
export function StatCard({ label, value, hint, tone = "default" }: { label: string; value: string; hint?: string; tone?: "default" | "success" | "warning" | "danger" }) {
  const color = { default: "text-foreground", success: "text-success", warning: "text-warning", danger: "text-danger" }[tone];
  return (
    <Card><CardContent>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-3xl font-semibold tabular-nums", color)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </CardContent></Card>
  );
}
