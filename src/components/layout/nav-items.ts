import { LayoutDashboard, Calculator, GraduationCap, BarChart3, BookOpen, ListChecks, Settings, type LucideIcon } from "lucide-react";
export type NavItem = { href: string; label: string; icon: LucideIcon };
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calculator", label: "Grade calculator", icon: Calculator },
  { href: "/gpa", label: "GPA and CGPA", icon: GraduationCap },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/tasks", label: "Tasks", icon: ListChecks },
  { href: "/settings", label: "Settings", icon: Settings },
];
