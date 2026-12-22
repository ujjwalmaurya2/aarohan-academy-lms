# Aarohan Academy — Premium Coaching LMS & Live Class Platform (Demo by iWAAT)

A production-oriented, light-first Coaching Learning Management System (LMS) demo built with React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Framer Motion, Recharts, and a Supabase-ready PostgreSQL + RLS schema.

## What's Included

- **Public Website (`/`, `/courses`, `/courses/:batchId`)**
  - Solid-color editorial design (zero gradients), interactive Batch Isolation Explorer (`Batch A → History → Ancient History → Chapter 1`), course discovery, demo inquiry form (no fake payment checkout), faculty profiles (labeled demo), sample testimonials, and FAQ.
- **Authentication & Role Switcher (`/login`, `/signup`, `/forgot-password`)**
  - Super Admin, Faculty, and Student (Batches A, B, C) personas.
  - Seeded demo password: `demo`.
- **Student Portal (`/student/*`)**
  - Personalized dashboard, live-now highlight, batch-scoped syllabus explorer, YouTube embedded classroom player (`/student/classes/:classId`) with unavailable-stream fallback & personal notes, Live Classes, Daily DPPs, Sample PYQ Library, timed MCQ Practice Engine (negative marking, multi-select, question palette, mark for review, auto-submit on timeout, authoritative scoring breakdown, retry incorrect), PDF handout previewer, Performance Analytics, and Announcements.
- **Super Admin & Faculty Console (`/admin/*`)**
  - Full 16-section operational sidebar: Overview, Analytics, Batches, Students, Faculty, Subjects, Chapters, Live Classes, Recorded Classes, Study Materials, MCQ Question Bank (with CSV bulk import & row-level validation), DPP Management, PYQ Library, Tests & Results, Announcements, and Settings.
  - Centerpiece **YouTube Live Class Manager** with strict URL parser (`watch?v=`, `youtu.be/`, `/live/`, `/embed/`), ID validation, official YouTube embed preview, and transparent separation of admin-managed class status vs unverified YouTube API status.
- **Supabase Migration & Seed (`supabase/`)**
  - Normalized schema with strict Row Level Security (RLS), `question_answer_keys` separated from student-readable tables, and audit logs.

## Demo Accounts

| Role | Email | Password | Access |
| --- | --- | --- | --- |
| Super Admin | `admin@aarohanacademy.demo` | `demo` | Full institute management |
| Faculty (History) | `ananya@aarohanacademy.demo` | `demo` | Batch A History & Polity only |
| Student — Batch A | `aarav.batcha@aarohanacademy.demo` | `demo` | Batch A published content only |
| Student — Batch B | `priya.batchb@aarohanacademy.demo` | `demo` | Batch B published content only |
| Student — Batch C | `rohan.batchc@aarohanacademy.demo` | `demo` | Batch C published content only |

## Local Setup

```bash
npm install
npm run dev
```

Build, typecheck, and run tests:

```bash
npm run typecheck
npm test
npm run build
```

## Connecting Real Backend Services

1. Copy `.env.example` to `.env`.
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and set `VITE_FORCE_DEMO_MODE=false`.
3. Apply `supabase/migrations/20261222000001_initial_lms_schema.sql` and `supabase/seed.sql` to your Supabase PostgreSQL instance.
4. Keep `SUPABASE_SERVICE_ROLE_KEY` and `YOUTUBE_DATA_API_KEY` strictly on the server (e.g., Supabase Edge Functions) — never expose them in `VITE_*` client variables.

## Demo Mode Disclosures

- **Persistence:** Without Supabase credentials, changes save to browser `localStorage` and can be reset anytime from the top Demo Mode banner.
- **YouTube Verification:** Without a server-side `VITE_YOUTUBE_STATUS_PROXY_URL`, live stream status displays as **Unverified**.
- **Unlisted YouTube Privacy:** Unlisted videos are shareable by link and are not truly private.
- **PDF Storage:** Demo mode renders document previews locally; production uses private Supabase Storage with signed URLs.
- **Payments & Notifications:** Enrollment uses an inquiry-only flow. Browser push/email notifications require external provider wiring.
