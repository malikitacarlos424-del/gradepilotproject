"use client";
import { useState } from "react";
import { useTheme } from "next-themes";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/dashboard/empty-state";

type Tone = "success" | "warning" | "danger";
function usePalette() {
  const dark = useTheme().resolvedTheme === "dark";
  return dark
    ? { accent: "#60a5fa", navy: "#a5b4fc", success: "#4ade80", warning: "#fb923c", danger: "#f87171", grid: "#2b3550", text: "#b6c0d4", bg: "#141b2d" }
    : { accent: "#2563eb", navy: "#14234d", success: "#15803d", warning: "#c2410c", danger: "#b91c1c", grid: "#e2e8f0", text: "#475569", bg: "#ffffff" };
}

function Frame({ label, children }: { label: string; children: React.ReactElement }) {
  return <div className="h-72 w-full" role="img" aria-label={label}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}
const Empty = ({ body }: { body: string }) => <EmptyState title="Not enough data yet" body={body} />;
const round = (n: number) => Math.round(n * 100) / 100;

function axes(p: ReturnType<typeof usePalette>, domain: [number, number], unit = "") {
  return (<>
    <CartesianGrid stroke={p.grid} strokeDasharray="3 3" vertical={false} />
    <XAxis dataKey="name" tick={{ fill: p.text, fontSize: 12 }} stroke={p.grid} />
    <YAxis domain={domain} tick={{ fill: p.text, fontSize: 12 }} stroke={p.grid} unit={unit} width={44} />
    <Tooltip contentStyle={{ background: p.bg, border: `1px solid ${p.grid}`, borderRadius: 8, color: p.text }} formatter={(v: number) => round(v)} />
  </>);
}

export function GpaProgressionChart({ data, maxPoints }: { data: { name: string; gpa: number; cgpa: number }[]; maxPoints: number }) {
  const p = usePalette();
  if (data.length === 0) return <Empty body="Grade at least one course in a semester to see your GPA and CGPA." />;
  return (
    <Frame label={`GPA and CGPA by semester across ${data.length} semesters`}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        {axes(p, [0, maxPoints])}<Legend />
        <Line type="monotone" dataKey="gpa" name="GPA" stroke={p.accent} strokeWidth={2.5} dot={{ r: 4 }} />
        <Line type="monotone" dataKey="cgpa" name="CGPA" stroke={p.navy} strokeWidth={2.5} strokeDasharray="5 4" dot={{ r: 4 }} />
      </LineChart>
    </Frame>
  );
}

export function SemesterAverageChart({ data }: { data: { name: string; average: number }[] }) {
  const p = usePalette();
  if (data.length === 0) return <Empty body="Enter scores for assessments to see each semester's average." />;
  return (
    <Frame label="Average percentage on graded work for each semester">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>{axes(p, [0, 100], "%")}<Bar dataKey="average" name="Average %" fill={p.accent} radius={[4, 4, 0, 0]} /></BarChart>
    </Frame>
  );
}

export function CourseComparisonChart({ data }: { data: { name: string; performance: number; target: number | null }[] }) {
  const p = usePalette();
  if (data.length === 0) return <Empty body="Enter scores in at least one course to compare courses." />;
  const hasTarget = data.some((d) => d.target !== null);
  return (
    <Frame label="Performance on graded work compared with target for each course">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        {axes(p, [0, 100], "%")}<Legend />
        <Bar dataKey="performance" name="Performance so far" fill={p.accent} radius={[4, 4, 0, 0]} />
        {hasTarget && <Bar dataKey="target" name="Target" fill={p.grid} stroke={p.text} radius={[4, 4, 0, 0]} />}
      </BarChart>
    </Frame>
  );
}

export type CourseAssessments = { id: string; code: string; items: { name: string; percent: number; tone: Tone }[] };
export function AssessmentChart({ courses }: { courses: CourseAssessments[] }) {
  const p = usePalette();
  const [id, setId] = useState(courses[0]?.id ?? "");
  const course = courses.find((c) => c.id === id) ?? courses[0];
  if (!course) return <Empty body="Enter scores for assessments to see how each one went." />;
  return (
    <div className="space-y-3">
      <Select aria-label="Course" className="w-full sm:w-64" value={course.id} onChange={(e) => setId(e.target.value)}>{courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}</Select>
      <Frame label={`Score percentage on each graded assessment in ${course.code}`}>
        <BarChart data={course.items.map((i) => ({ ...i }))} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          {axes(p, [0, 100], "%")}
          <Bar dataKey="percent" name="Score %" radius={[4, 4, 0, 0]}>{course.items.map((i, k) => <Cell key={k} fill={p[i.tone]} />)}</Bar>
        </BarChart>
      </Frame>
      <p className="text-xs text-muted-foreground">Green is strong, orange is passing but weaker, red is failing, judged by your own grading system.</p>
    </div>
  );
}

export function TypeChart({ data }: { data: { name: string; percent: number }[] }) {
  const p = usePalette();
  if (data.length === 0) return <Empty body="Enter scores to compare quizzes, assignments, exams and more." />;
  return (
    <Frame label="Weighted average percentage for each assessment type">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>{axes(p, [0, 100], "%")}<Bar dataKey="percent" name="Average %" fill={p.navy} radius={[4, 4, 0, 0]} /></BarChart>
    </Frame>
  );
}

export function TrendChart({ data }: { data: { name: string; percent: number }[] }) {
  const p = usePalette();
  if (data.length < 2) return <Empty body="Enter at least two scores to see how your results change over time." />;
  return (
    <Frame label={`Score percentage across ${data.length} graded assessments in date order`}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>{axes(p, [0, 100], "%")}<Line type="monotone" dataKey="percent" name="Score %" stroke={p.accent} strokeWidth={2.5} dot={{ r: 3 }} /></LineChart>
    </Frame>
  );
}
