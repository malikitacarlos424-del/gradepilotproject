export type Boundary = { letter: string; minPercent: number; maxPercent: number; gradePoints: number };

/** Highest boundary whose minimum the percentage reaches. Handles gaps such as 79.99 -> 80. */
export function boundaryFor(boundaries: Boundary[], percent: number): Boundary | null {
  if (!Number.isFinite(percent)) return null;
  const sorted = [...boundaries].sort((a, b) => b.minPercent - a.minPercent);
  return sorted.find((b) => percent + 1e-9 >= b.minPercent) ?? null;
}

/** Returns a list of problems with a set of grade boundaries (empty list = valid). */
export function validateBoundaries(rows: Boundary[], scale: number): string[] {
  const errs: string[] = [];
  if (rows.length === 0) return ["Add at least one grade"];
  const seen = new Set<string>();
  const ok: Boundary[] = [];
  for (const r of rows) {
    const letter = r.letter.trim();
    if (!letter) { errs.push("Every grade needs a letter"); continue; }
    if (seen.has(letter)) errs.push(`The letter ${letter} is used twice`);
    seen.add(letter);
    if (![r.minPercent, r.maxPercent, r.gradePoints].every(Number.isFinite)) { errs.push(`${letter}: enter numbers for the percentages and points`); continue; }
    if (r.minPercent < 0 || r.maxPercent > 100) errs.push(`${letter}: percentages must be between 0 and 100`);
    else if (r.minPercent > r.maxPercent) errs.push(`${letter}: the minimum is higher than the maximum`);
    if (r.gradePoints < 0 || r.gradePoints > scale) errs.push(`${letter}: points must be between 0 and ${scale}`);
    ok.push(r);
  }
  const sorted = [...ok].sort((a, b) => a.minPercent - b.minPercent);
  for (let i = 1; i < sorted.length; i++)
    if (sorted[i].minPercent <= sorted[i - 1].maxPercent) errs.push(`${sorted[i - 1].letter} and ${sorted[i].letter} overlap`);
  if (sorted.length && sorted[0].minPercent !== 0) errs.push("The lowest grade must start at 0%");
  if (sorted.length && sorted[sorted.length - 1].maxPercent !== 100) errs.push("The highest grade must end at 100%");
  return [...new Set(errs)];
}
