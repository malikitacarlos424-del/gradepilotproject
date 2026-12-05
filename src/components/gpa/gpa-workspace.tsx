"use client";
import { useMemo, useState } from "react";
import { computeCgpa } from "@/lib/calc/gpa";
import type { Boundary } from "@/lib/calc/grading";
import type { CourseRow, GradingSystem, SemesterRow, Suggestion } from "@/lib/data/gpa";
import { SemesterPanel } from "./semester-panel";
import { TargetPredictor } from "./target-predictor";
import { GradingEditor } from "./grading-editor";
import { EmptyState } from "@/components/dashboard/empty-state";
import { cn } from "@/lib/utils";

const TABS = [["gpa", "Semesters and CGPA"], ["target", "Target predictor"], ["grading", "Grading system"]] as const;
type Props = { semesters: SemesterRow[]; courses: CourseRow[]; boundaries: Boundary[]; system: GradingSystem | null; suggestions: Record<string, Suggestion> };

export function GpaWorkspace({ semesters, courses, boundaries, system, suggestions }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("gpa");
  const cgpa = useMemo(() => computeCgpa(semesters.map((s) => ({ id: s.id, courses: courses.filter((c) => c.semesterId === s.id) })), boundaries), [semesters, courses, boundaries]);

  if (!system) return <EmptyState title="No grading system found" body="Log out and back in. A default grading system is created when your account is set up." />;
  return (
    <div className="space-y-6">
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cn("whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium", tab === id ? "border-accent text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{label}</button>
        ))}
      </div>
      {tab === "gpa" && <SemesterPanel semesters={semesters} courses={courses} boundaries={boundaries} suggestions={suggestions} />}
      {tab === "target" && <TargetPredictor boundaries={boundaries} defaultCgpa={cgpa.cgpa} defaultCredits={cgpa.creditsCounted} />}
      {tab === "grading" && <GradingEditor key={JSON.stringify(boundaries)} system={system} boundaries={boundaries} />}
    </div>
  );
}
