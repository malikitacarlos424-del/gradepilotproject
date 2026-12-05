import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { Insight } from "@/lib/calc/analytics";
import { cn } from "@/lib/utils";

const STYLE = {
  success: ["text-success", CheckCircle2], warning: ["text-warning", AlertTriangle],
  danger: ["text-danger", XCircle], info: ["text-accent", Info],
} as const;

export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="space-y-3">
      {insights.map((i, k) => {
        const [cls, Icon] = STYLE[i.tone];
        return <li key={k} className="flex items-start gap-3 text-sm"><Icon className={cn("mt-0.5 h-4 w-4 shrink-0", cls)} aria-hidden /><span>{i.text}</span></li>;
      })}
    </ul>
  );
}
