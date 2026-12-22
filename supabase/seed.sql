-- =============================================================================
-- Demo Seed Script for Aarohan Academy (Demo by iWAAT)
-- Run after 20261222000001_initial_lms_schema.sql
-- Note: Auth users should be created via Supabase Auth Admin API or dashboard
-- before attaching profile rows. This seed inserts institution, batches, and subjects.
-- =============================================================================

insert into public.institutions (id, name, tagline, agency_attribution, timezone, support_email, support_phone, address)
values (
  '10000000-0000-0000-0000-000000000001',
  'Aarohan Academy',
  'Structured Live Classes, Practice & Mentorship for Serious Aspirants',
  'Demo Platform engineered by iWAAT',
  'Asia/Kolkata',
  'admissions@aarohanacademy.demo',
  '+91 98765 01020',
  'Civil Lines Academic Complex, Prayagraj, Uttar Pradesh (Demo Address)'
) on conflict (id) do nothing;

insert into public.batches (id, institution_id, code, name, description, exam_category, session, schedule_summary, is_published)
values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'BATCH-A', 'Batch A — Foundation GS', 'Comprehensive foundation covering History, Polity, and Geography with daily live lectures, DPPs, and curated PYQ practice.', 'UPSC & State PCS', '2026-27', 'Mon–Sat · 07:00 PM – 09:00 PM IST', true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'BATCH-B', 'Batch B — Quantitative Mastery', 'High-speed arithmetic, reasoning, and data interpretation track built for SSC CGL Tier I & II preparation.', 'SSC CGL & CPO', '2026-27', 'Mon–Fri · 05:30 PM – 07:30 PM IST', true),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'BATCH-C', 'Batch C — Banking & Current Affairs', 'Focused banking awareness, economy, and daily editorial analysis with timed sectional mocks.', 'IBPS & SBI PO', '2026-27', 'Tue–Sun · 08:00 AM – 09:45 AM IST', true)
on conflict (id) do nothing;

insert into public.subjects (id, institution_id, code, name, description, icon_key, accent_color, display_order)
values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'HIST', 'History', 'Ancient, Medieval, and Modern Indian History aligned with prelims and mains.', 'landmark', '#3156D9', 1),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'POL', 'Indian Polity', 'Constitutional framework, Parliament, Judiciary, and governance.', 'scale', '#9333EA', 2),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'QUANT', 'Quantitative Aptitude', 'Number systems, algebra, geometry, and speed calculation drills.', 'calculator', '#F59E0B', 3),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 'ECON', 'Economy & Banking', 'Monetary policy, banking structure, budgets, and current financial affairs.', 'globe', '#16A34A', 4)
on conflict (id) do nothing;
