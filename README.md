# GradePilot

Grades, GPA, targets and tasks for university students. Next.js (App Router) + TypeScript + Tailwind + Supabase + Recharts.

## What's included
Auth (register, login, password reset) · Dashboard · Grade calculator with reverse calculator · GPA, CGPA and target predictor ·
Configurable grading systems (4.0 / 5.0 / 7.0 / 10.0) · Analytics and insights · Course and semester management · Tasks · Settings.

Not built (planned for later): study timetable, academic calendar, goals page, Pomodoro/study tracking, automatic reminders.

## Run
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Supabase values.
3. In Supabase's SQL Editor run `supabase/migrations/0001_schema.sql`, then `0002_gpa_functions.sql`.
4. `npm run dev`

## Check
`npm run typecheck` · `npm test` · `npm run build`

## Structure
- `src/lib/calc/` pure, unit-tested maths (grades, GPA/CGPA, analytics, tasks). No database access.
- `src/app/actions/` server actions. Each validates with Zod, then writes through Supabase with Row Level Security.
- `src/lib/validations/` Zod schemas shared by forms and server actions.
- `supabase/migrations/` database schema, constraints, RLS policies and functions.

Deployment: see `DEPLOYMENT.md`.
