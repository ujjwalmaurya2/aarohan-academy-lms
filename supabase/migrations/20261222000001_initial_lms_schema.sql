-- =============================================================================
-- Aarohan Academy Coaching LMS & Live Class Platform (Demo Architecture by iWAAT)
-- Initial Normalized PostgreSQL Schema + Strict Row Level Security (RLS)
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Enums
do $$ begin
  create type user_role as enum ('super_admin', 'faculty', 'student');
exception when duplicate_object then null; end $$;

do $$ begin
  create type admin_class_status as enum ('draft', 'scheduled', 'live', 'completed', 'cancelled', 'unavailable');
exception when duplicate_object then null; end $$;

do $$ begin
  create type youtube_verification_status as enum (
    'unverified',
    'verified_live',
    'verified_upcoming',
    'verified_recorded',
    'verified_unavailable'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type question_type as enum ('single_choice', 'multiple_choice');
exception when duplicate_object then null; end $$;

do $$ begin
  create type difficulty_level as enum ('easy', 'medium', 'hard');
exception when duplicate_object then null; end $$;

do $$ begin
  create type practice_category as enum ('dpp', 'pyq', 'topic_mcq', 'chapter_practice', 'mock_test', 'custom_test');
exception when duplicate_object then null; end $$;

do $$ begin
  create type material_type as enum ('pdf_notes', 'worksheet', 'assignment', 'syllabus', 'reference', 'answer_key');
exception when duplicate_object then null; end $$;

-- 2. Institutions & Profiles
create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text not null default '',
  agency_attribution text not null default 'Built by iWAAT',
  timezone text not null default 'Asia/Kolkata',
  support_email text,
  support_phone text,
  address text,
  primary_color text not null default '#3156D9',
  allow_student_signup boolean not null default true,
  max_upload_size_mb integer not null default 20 check (max_upload_size_mb between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  institution_id uuid references public.institutions(id) on delete set null,
  email text not null unique,
  full_name text not null,
  role user_role not null default 'student',
  phone text,
  bio text,
  specialization text,
  enrollment_code text unique,
  is_active boolean not null default true,
  last_active_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Dynamic Batch / Subject / Chapter Hierarchy
create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  code text not null,
  name text not null,
  description text not null default '',
  exam_category text not null default 'General Competition',
  session text not null default '2026-27',
  schedule_summary text not null default '',
  lead_faculty_id uuid references public.profiles(id) on delete set null,
  is_published boolean not null default true,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, code)
);

create table if not exists public.batch_enrollments (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'paused', 'completed')),
  enrolled_at timestamptz not null default now(),
  unique (batch_id, student_id)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  code text not null,
  name text not null,
  description text not null default '',
  icon_key text not null default 'book',
  accent_color text not null default '#3156D9',
  display_order integer not null default 0,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, code)
);

create table if not exists public.batch_subjects (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  faculty_id uuid references public.profiles(id) on delete set null,
  display_order integer not null default 0,
  unique (batch_id, subject_id)
);

create table if not exists public.faculty_assignments (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.profiles(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  unique (faculty_id, batch_id, subject_id)
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  module_name text not null default 'Core Module',
  title text not null,
  description text not null default '',
  learning_objectives text[] not null default '{}',
  display_order integer not null default 0,
  is_published boolean not null default false,
  is_archived boolean not null default false,
  available_from timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. YouTube Live Classes & Recordings
create table if not exists public.live_classes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  batch_id uuid not null references public.batches(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  faculty_id uuid references public.profiles(id) on delete set null,
  youtube_video_id text not null check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  youtube_url text not null,
  thumbnail_path text,
  scheduled_start_at timestamptz not null,
  scheduled_end_at timestamptz not null,
  admin_status admin_class_status not null default 'draft',
  verified_stream_status youtube_verification_status not null default 'unverified',
  status_last_checked_at timestamptz,
  is_recording_available boolean not null default false,
  recording_video_id text check (recording_video_id is null or recording_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  class_notes text,
  created_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (scheduled_end_at > scheduled_start_at)
);

-- 5. Study Materials & Private Storage Metadata
create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  material_type material_type not null default 'pdf_notes',
  batch_id uuid not null references public.batches(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  storage_path text not null,
  allow_download boolean not null default true,
  is_published boolean not null default false,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. MCQ Question Bank, DPPs, PYQs & Tests
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  question_type question_type not null default 'single_choice',
  prompt text not null,
  image_path text,
  explanation text not null default '',
  difficulty difficulty_level not null default 'medium',
  marks numeric(6,2) not null default 2.00 check (marks > 0),
  negative_marks numeric(6,2) not null default 0.50 check (negative_marks >= 0),
  topic_tag text not null default '',
  is_pyq boolean not null default false,
  pyq_exam_name text,
  pyq_year integer,
  pyq_source_note text,
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  option_text text not null,
  display_order integer not null default 0
);

-- Keep authoritative answer keys in a separate table so students cannot read them directly
create table if not exists public.question_answer_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_option_ids uuid[] not null check (array_length(correct_option_ids, 1) >= 1)
);

create table if not exists public.practice_sets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  instructions text[] not null default '{}',
  category practice_category not null,
  batch_id uuid not null references public.batches(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  duration_minutes integer not null default 15 check (duration_minutes >= 1),
  negative_marking_enabled boolean not null default true,
  assigned_date timestamptz,
  due_date timestamptz,
  result_release_at timestamptz,
  attached_material_id uuid references public.study_materials(id) on delete set null,
  exam_name text,
  exam_year integer,
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.practice_set_questions (
  practice_set_id uuid not null references public.practice_sets(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  display_order integer not null default 0,
  primary key (practice_set_id, question_id)
);

create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  practice_set_id uuid not null references public.practice_sets(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  started_at timestamptz not null,
  submitted_at timestamptz not null default now(),
  duration_seconds integer not null check (duration_seconds >= 0),
  score numeric(8,2) not null,
  max_score numeric(8,2) not null,
  correct_count integer not null,
  incorrect_count integer not null,
  unanswered_count integer not null,
  auto_submitted boolean not null default false
);

create table if not exists public.test_attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.test_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option_ids uuid[] not null default '{}',
  marked_for_review boolean not null default false,
  is_correct boolean not null default false,
  marks_awarded numeric(6,2) not null default 0
);

-- 7. Announcements, Progress, Inquiries & Audit Logs
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null default 'general',
  target_batch_ids uuid[] not null default '{}',
  is_pinned boolean not null default false,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.student_resource_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  resource_type text not null check (resource_type in ('live_class', 'material', 'chapter')),
  resource_id uuid not null,
  completed boolean not null default false,
  bookmarked boolean not null default false,
  personal_notes text,
  updated_at timestamptz not null default now(),
  unique (user_id, resource_type, resource_id)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

-- 8. Indexes for common queries
create index if not exists idx_enrollments_student on public.batch_enrollments(student_id);
create index if not exists idx_enrollments_batch on public.batch_enrollments(batch_id);
create index if not exists idx_chapters_batch_subject on public.chapters(batch_id, subject_id);
create index if not exists idx_live_classes_batch_status on public.live_classes(batch_id, admin_status);
create index if not exists idx_live_classes_chapter on public.live_classes(chapter_id);
create index if not exists idx_materials_batch_subject on public.study_materials(batch_id, subject_id);
create index if not exists idx_practice_sets_batch_cat on public.practice_sets(batch_id, category);
create index if not exists idx_attempts_student on public.test_attempts(student_id);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

-- 9. Authorization helper functions (SECURITY DEFINER avoids recursive RLS)
create or replace function public.current_user_role()
returns user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() = 'super_admin', false)
$$;

create or replace function public.is_enrolled_in_batch(target_batch uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.batch_enrollments
    where batch_id = target_batch and student_id = auth.uid() and status = 'active'
  )
$$;

create or replace function public.is_faculty_assigned(target_batch uuid, target_subject uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.faculty_assignments
    where batch_id = target_batch and subject_id = target_subject and faculty_id = auth.uid()
  )
$$;

-- 10. Enable RLS on all exposed tables
alter table public.institutions enable row level security;
alter table public.profiles enable row level security;
alter table public.batches enable row level security;
alter table public.batch_enrollments enable row level security;
alter table public.subjects enable row level security;
alter table public.batch_subjects enable row level security;
alter table public.faculty_assignments enable row level security;
alter table public.chapters enable row level security;
alter table public.live_classes enable row level security;
alter table public.study_materials enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.question_answer_keys enable row level security;
alter table public.practice_sets enable row level security;
alter table public.practice_set_questions enable row level security;
alter table public.test_attempts enable row level security;
alter table public.test_attempt_answers enable row level security;
alter table public.announcements enable row level security;
alter table public.student_resource_progress enable row level security;
alter table public.audit_logs enable row level security;

-- 11. Core RLS Policies (Strict Batch Isolation + Role Enforcement)
create policy "profiles_self_read_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_super_admin());

create policy "profiles_admin_manage" on public.profiles
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "batches_public_published_or_admin" on public.batches
  for select using (is_published = true or public.is_super_admin() or public.is_enrolled_in_batch(id));

create policy "batches_admin_write" on public.batches
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "enrollments_self_or_admin" on public.batch_enrollments
  for select using (student_id = auth.uid() or public.is_super_admin());

create policy "enrollments_admin_write" on public.batch_enrollments
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "chapters_strict_batch_read" on public.chapters
  for select using (
    public.is_super_admin()
    or public.is_faculty_assigned(batch_id, subject_id)
    or (is_published = true and is_archived = false and public.is_enrolled_in_batch(batch_id))
  );

create policy "chapters_admin_or_faculty_write" on public.chapters
  for all using (public.is_super_admin() or public.is_faculty_assigned(batch_id, subject_id))
  with check (public.is_super_admin() or public.is_faculty_assigned(batch_id, subject_id));

create policy "live_classes_strict_batch_read" on public.live_classes
  for select using (
    public.is_super_admin()
    or public.is_faculty_assigned(batch_id, subject_id)
    or (published_at is not null and admin_status <> 'draft' and public.is_enrolled_in_batch(batch_id))
  );

create policy "live_classes_admin_or_faculty_write" on public.live_classes
  for all using (public.is_super_admin() or public.is_faculty_assigned(batch_id, subject_id))
  with check (public.is_super_admin() or public.is_faculty_assigned(batch_id, subject_id));

create policy "materials_strict_batch_read" on public.study_materials
  for select using (
    public.is_super_admin()
    or public.is_faculty_assigned(batch_id, subject_id)
    or (is_published = true and public.is_enrolled_in_batch(batch_id))
  );

create policy "materials_admin_or_faculty_write" on public.study_materials
  for all using (public.is_super_admin() or public.is_faculty_assigned(batch_id, subject_id))
  with check (public.is_super_admin() or public.is_faculty_assigned(batch_id, subject_id));

-- Answer keys strictly hidden from students
create policy "answer_keys_staff_only" on public.question_answer_keys
  for all using (public.current_user_role() in ('super_admin', 'faculty'))
  with check (public.current_user_role() in ('super_admin', 'faculty'));

create policy "practice_sets_strict_batch_read" on public.practice_sets
  for select using (
    public.is_super_admin()
    or public.is_faculty_assigned(batch_id, subject_id)
    or (is_published = true and public.is_enrolled_in_batch(batch_id))
  );

create policy "attempts_student_own_read" on public.test_attempts
  for select using (student_id = auth.uid() or public.is_super_admin());

create policy "progress_student_own_manage" on public.student_resource_progress
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "announcements_batch_scoped_read" on public.announcements
  for select using (
    public.is_super_admin()
    or array_length(target_batch_ids, 1) is null
    or exists (
      select 1 from public.batch_enrollments e
      where e.student_id = auth.uid() and e.status = 'active' and e.batch_id = any(target_batch_ids)
    )
  );

create policy "audit_logs_admin_only" on public.audit_logs
  for select using (public.is_super_admin());

-- Note: test attempt submission & score calculation should execute via a trusted
-- SECURITY DEFINER RPC or Supabase Edge Function (submit_practice_attempt) using
-- question_answer_keys so students can never forge scores from the browser.
