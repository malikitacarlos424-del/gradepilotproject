import type { Boundary } from "./grading";
export type Scale = 4 | 5 | 7 | 10;
export const SCALES: Scale[] = [4, 5, 7, 10];
const b = (letter: string, minPercent: number, maxPercent: number, gradePoints: number): Boundary => ({ letter, minPercent, maxPercent, gradePoints });

/** Common starting points only. Universities differ, so every value stays editable. */
export const PRESETS: Record<Scale, Boundary[]> = {
  4: [b("A", 80, 100, 4), b("B", 70, 79.99, 3), b("C", 60, 69.99, 2), b("D", 50, 59.99, 1), b("F", 0, 49.99, 0)],
  5: [b("A", 70, 100, 5), b("B", 60, 69.99, 4), b("C", 50, 59.99, 3), b("D", 45, 49.99, 2), b("E", 40, 44.99, 1), b("F", 0, 39.99, 0)],
  7: [b("HD", 85, 100, 7), b("D", 75, 84.99, 6), b("C", 65, 74.99, 5), b("P", 50, 64.99, 4), b("F", 0, 49.99, 0)],
  10: [b("O", 90, 100, 10), b("A+", 80, 89.99, 9), b("A", 70, 79.99, 8), b("B+", 60, 69.99, 7), b("B", 50, 59.99, 6), b("C", 40, 49.99, 5), b("F", 0, 39.99, 0)],
};
