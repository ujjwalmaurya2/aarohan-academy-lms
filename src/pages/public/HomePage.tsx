import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FolderTree,
  History,
  Lock,
  PlayCircle,
  Radio,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, FieldLabel, Input, Select, SubjectIcon, Textarea } from '../../components/ui';
import { BatchBanner } from '../../components/ui/BatchBanner';
import { formatDateTimeIST } from '../../lib/utils';

const demoTestimonials = [
  {
    name: 'Ritika Sen (Sample Testimonial)',
    batch: 'Batch A — Foundation GS',
    quote:
      'Having the live class, PDF notes, Ancient History DPP, and PYQs right under Chapter 1 removed the WhatsApp link chaos during prelims revision.',
  },
  {
    name: 'Mohit Agarwal (Sample Testimonial)',
    batch: 'Batch B — Quantitative Mastery',
    quote:
      'The timed percentage drills with instant negative-marking breakdowns helped me track accuracy week over week without spreadsheets.',
  },
  {
    name: 'Neha Kulkarni (Sample Testimonial)',
    batch: 'Batch C — Banking & Economy',
    quote:
      'Because Batch C announcements and RBI policy notes stay separated from other cohorts, I only see the classes relevant to my exam.',
  },
];

const faqs = [
  {
    q: 'How does the YouTube Live Class Manager work without extra video hosting fees?',
    a: 'Administrators schedule a class, paste a YouTube live or video URL (watch, youtu.be, /live/, or /embed/), validate the video ID, preview the official embed, and publish it to a specific batch, subject, and chapter. Video delivery stays on YouTube while batch navigation and learning resources live inside your academy portal.',
  },
  {
    q: 'Can students in Batch B access Batch A classes or PDF notes by changing the URL?',
    a: 'No. Every batch, chapter, class, practice set, and study material is strictly scoped to enrolled batches. In this demo, attempting to open a Batch A URL while signed in as a Batch B student triggers an explicit authorization-denied screen. In production, PostgreSQL Row Level Security (RLS) enforces this rule on the server.',
  },
  {
    q: 'Are unlisted YouTube videos completely private?',
    a: 'No. Unlisted YouTube links can still be shared outside the LMS by anyone who has the URL. Our platform clearly documents this limitation inside the admin panel so institutes can choose whether to use YouTube for cost-effective teaching or upgrade sensitive paid cohorts to a DRM-capable provider later.',
  },
  {
    q: 'Is this connected to a real backend or payment gateway right now?',
    a: 'This is an interactive demonstration built by iWAAT running in Demo Mode with seeded local data. No live payments are processed, and Supabase credentials can be connected in .env to switch to production PostgreSQL, Auth, and private Storage.',
  },
];

export const HomePage: React.FC = () => {
  const { db, submitInquiry } = useData();
  const { showToast } = useToast();
  const [selectedDemoBatch, setSelectedDemoBatch] = useState<'batch-a' | 'batch-b' | 'batch-c'>('batch-a');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [inquiryForm, setInquiryForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    targetBatchId: 'batch-a',
    message: '',
  });
  const [inquirySent, setInquirySent] = useState(false);

  const publishedBatches = db.batches.filter((b) => b.isPublished && !b.isArchived);
  const facultyUsers = db.users.filter((u) => u.role === 'faculty' && u.isActive);
  const liveOrUpcoming = db.liveClasses.filter((c) => c.isPublished && c.adminStatus !== 'draft').slice(0, 3);

  const previewBatch = db.batches.find((b) => b.id === selectedDemoBatch) ?? db.batches[0];
  const previewSubjectIds = db.batchSubjects
    .filter((bs) => bs.batchId === previewBatch.id)
    .map((bs) => bs.subjectId);
  const previewSubject = db.subjects.find((s) => previewSubjectIds.includes(s.id)) ?? db.subjects[0];
  const previewChapter = db.chapters.find(
    (c) => c.batchId === previewBatch.id && c.subjectId === previewSubject.id && c.isPublished
  );

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryForm.fullName.trim() || !inquiryForm.phone.trim()) {
      showToast('Please enter your name and phone number', 'error');
      return;
    }
    submitInquiry({
      fullName: inquiryForm.fullName.trim(),
      email: inquiryForm.email.trim(),
      phone: inquiryForm.phone.trim(),
      targetBatchId: inquiryForm.targetBatchId,
      message: inquiryForm.message.trim() || 'Interested in a demo of the coaching platform.',
      source: 'public_homepage',
    });
    setInquirySent(true);
    setInquiryForm({ fullName: '', email: '', phone: '', targetBatchId: 'batch-a', message: '' });
    showToast('Demo inquiry recorded', 'success', 'Saved locally in demo mode. No external email was sent.');
  };

  return (
    <div>
      {/* HERO — Clean Editorial Split with Live Hierarchy Explorer (Zero Gradients) */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#172554]">
              <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
              Interactive coaching platform demo by iWAAT
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#172554] sm:text-4xl lg:text-[44px] lg:leading-[1.12]">
              One calm classroom for every batch, live stream, note, and practice test.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#475569]">
              {db.settings.name} demonstrates how modern coaching institutes run isolated batches, schedule YouTube-hosted live classes, distribute chapter PDFs, and track MCQ accuracy from a single admin panel.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/login?role=student">
                <Button size="lg" variant="primary">
                  Try Student Portal
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login?role=super_admin">
                <Button size="lg" variant="navy">
                  Open Super Admin
                </Button>
              </Link>
              <Link to="/courses">
                <Button size="lg" variant="outline">
                  Explore Batches
                </Button>
              </Link>
            </div>
            <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-[#E2E8F0] pt-6">
              <div>
                <p className="text-xl font-bold text-[#172554] tabular-nums">{publishedBatches.length}</p>
                <p className="text-xs text-[#64748B]">Isolated demo batches</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#172554] tabular-nums">{db.liveClasses.length}</p>
                <p className="text-xs text-[#64748B]">Live & recorded classes</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#172554] tabular-nums">{db.questions.length}</p>
                <p className="text-xs text-[#64748B]">MCQs & sample PYQs</p>
              </div>
            </div>
          </motion.div>

          {/* Interactive Batch Hierarchy Preview */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <Card className="overflow-hidden border-[#CBD5E1] shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#172554] px-4 py-3 text-white">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <FolderTree className="h-4 w-4 text-[#F59E0B]" />
                  Live Batch Isolation Explorer
                </div>
                <span className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                  Dynamic hierarchy
                </span>
              </div>

              <div className="p-4 sm:p-5">
                <div className="mb-4 flex gap-2">
                  {(['batch-a', 'batch-b', 'batch-c'] as const).map((id) => {
                    const b = db.batches.find((item) => item.id === id);
                    if (!b) return null;
                    const active = selectedDemoBatch === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedDemoBatch(id)}
                        className={`flex-1 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                          active
                            ? 'border-[#3156D9] bg-[#EEF2FF] text-[#3156D9]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#CBD5E1]'
                        }`}
                      >
                        {b.code}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#172554]">{previewBatch.name}</p>
                      <p className="mt-0.5 text-xs text-[#64748B]">{previewBatch.scheduleSummary}</p>
                    </div>
                    <Badge tone="green">
                      <Lock className="h-3 w-3" /> Isolated
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-2 border-l-2 border-[#3156D9] pl-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#172554]">
                      <SubjectIcon iconKey={previewSubject.iconKey} className="h-4 w-4 text-[#3156D9]" />
                      <span>Subject: {previewSubject.name}</span>
                    </div>
                    <div className="ml-2 rounded-lg border border-[#E2E8F0] bg-white p-3">
                      <p className="text-[11px] font-semibold text-[#64748B]">
                        {previewChapter?.moduleName ?? 'Core Module'}
                      </p>
                      <p className="text-xs font-bold text-[#172554]">
                        {previewChapter?.title ?? 'Chapter 1'}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {[
                          { label: 'Live Class', icon: Radio, color: 'text-[#DC2626]' },
                          { label: 'Recording', icon: PlayCircle, color: 'text-[#3156D9]' },
                          { label: 'PDF Notes', icon: FileText, color: 'text-[#16A34A]' },
                          { label: 'MCQs', icon: BookOpen, color: 'text-[#172554]' },
                          { label: 'PYQs', icon: History, color: 'text-[#9333EA]' },
                          { label: 'Daily DPP', icon: ClipboardCheck, color: 'text-[#F59E0B]' },
                        ].map((res) => {
                          const Icon = res.icon;
                          return (
                            <div
                              key={res.label}
                              className="flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5 text-[11px] font-semibold text-[#334155]"
                            >
                              <Icon className={`h-3.5 w-3.5 ${res.color}`} />
                              {res.label}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] text-[#64748B]">
                    Resources assigned to <strong>{previewBatch.code}</strong> stay hidden from other batches unless explicitly shared by an administrator.
                  </p>
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* COURSES / BATCHES OVERVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#172554]">
              Active demo batches & exam tracks
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#64748B]">
              Create, rename, archive, and assign subjects dynamically from the Super Admin panel. These three sample cohorts illustrate complete batch separation.
            </p>
          </div>
          <Link to="/courses">
            <Button variant="outline" size="sm">
              Compare all courses
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {publishedBatches.map((batch) => {
            const subjectCount = db.batchSubjects.filter((bs) => bs.batchId === batch.id).length;
            const classCount = db.liveClasses.filter((c) => c.batchId === batch.id && c.isPublished).length;
            const materialCount = db.materials.filter((m) => m.batchId === batch.id && m.isPublished).length;
            return (
              <Card key={batch.id} className="group flex flex-col overflow-hidden">
                <BatchBanner
                  batchId={batch.id}
                  examCategory={batch.examCategory}
                  accentColor={batch.accentColor}
                  code={batch.code}
                  aspectClassName="aspect-[16/9]"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex h-7 items-center rounded-md px-2 text-[11px] font-bold text-white"
                      style={{ backgroundColor: batch.accentColor }}
                    >
                      {batch.code}
                    </span>
                    <Badge tone="neutral">{batch.examCategory}</Badge>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#172554]">{batch.name}</h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#475569]">{batch.description}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#E2E8F0] py-2.5 text-center">
                    <div>
                      <p className="text-sm font-bold text-[#172554] tabular-nums">{subjectCount}</p>
                      <p className="text-[10px] text-[#64748B]">Subjects</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#172554] tabular-nums">{classCount}</p>
                      <p className="text-[10px] text-[#64748B]">Classes</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#172554] tabular-nums">{materialCount}</p>
                      <p className="text-[10px] text-[#64748B]">PDFs</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#172554] tabular-nums">
                      {batch.priceInr ? `₹${batch.priceInr.toLocaleString('en-IN')}` : batch.session}
                    </span>
                    <Link to={`/courses/${batch.id}`}>
                      <Button size="sm" variant="secondary">
                        View batch
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* SUBJECT CATEGORIES */}
      <section className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-[#172554]">Subjects & preparation modules</h2>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Reusable subject library assignable across multiple batches with custom ordering and faculty mapping.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {db.subjects
              .filter((s) => !s.isArchived)
              .map((subject) => (
                <div
                  key={subject.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div
                    className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: subject.accentColor }}
                  >
                    <SubjectIcon iconKey={subject.iconKey} className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#172554]">{subject.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{subject.description}</p>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* SOLID NAVY BAND — YOUTUBE LIVE CLASS MANAGER PREVIEW */}
      <section id="live-platform" className="bg-[#172554] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge tone="amber" className="mb-4">
                Signature module
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Conduct live classes on YouTube. Teach inside your own branded portal.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                Zero video streaming bills. Admins paste a YouTube live or video URL, validate the video ID, preview the official embedded player, and publish directly to the assigned batch, subject, and chapter.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-[#E2E8F0]">
                {[
                  'Supports watch?v=, youtu.be/, /live/, and /embed/ URLs',
                  'Separates admin-managed status from YouTube API verification',
                  'Shows unavailable/embedding-disabled fallback gracefully',
                  'Transparent about unlisted YouTube privacy limits',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <Link to="/login?role=super_admin">
                  <Button variant="primary" size="lg">
                    Try Live Class Manager
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-7">
              {liveOrUpcoming.map((cls) => {
                const batch = db.batches.find((b) => b.id === cls.batchId);
                const faculty = db.users.find((u) => u.id === cls.facultyId);
                return (
                  <div
                    key={cls.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-white/15 bg-white/5 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                            cls.adminStatus === 'live'
                              ? 'bg-[#DC2626] text-white'
                              : cls.adminStatus === 'completed'
                                ? 'bg-[#16A34A] text-white'
                                : 'bg-[#3156D9] text-white'
                          }`}
                        >
                          {cls.adminStatus === 'live'
                            ? 'Live now'
                            : cls.adminStatus === 'completed'
                              ? 'Recording'
                              : 'Scheduled'}
                        </span>
                        <span className="text-xs font-semibold text-[#93C5FD]">{batch?.code}</span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-white">{cls.title}</h3>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CBD5E1]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTimeIST(cls.scheduledStartAt)} IST
                        </span>
                        <span>{faculty?.fullName}</span>
                      </p>
                    </div>
                    <Link to="/login?role=student" className="shrink-0">
                      <Button size="sm" variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20">
                        Open in demo
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* PRACTICE, TEST SERIES & ANALYTICS HIGHLIGHTS */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#92400E]">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-[#172554]">Daily Practice Problems (DPP)</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Assign dated DPPs linked to specific chapters with optional PDF worksheets, negative marking, deadlines, and completion tracking.
            </p>
          </Card>
          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#F3E8FF] text-[#6B21A8]">
              <History className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-[#172554]">PYQ Library & CSV Bulk Import</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Filter clearly labeled sample PYQs by exam name, year, subject, and difficulty. Admins can bulk-import questions with row-level CSV validation.
            </p>
          </Card>
          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#166534]">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-[#172554]">Server-authoritative analytics</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Track scores, accuracy, weak chapters, and batch completion rates without trusting browser-submitted scores. Retry incorrect questions in one click.
            </p>
          </Card>
        </div>
      </section>

      {/* FACULTY PROFILES (DEMO) */}
      <section id="faculty" className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#172554]">Faculty team</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Sample faculty profiles demonstrating role-scoped batch and subject assignments.
              </p>
            </div>
            <Badge tone="amber">Demo profiles</Badge>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {facultyUsers.map((fac) => {
              const assignments = db.facultyAssignments.filter((fa) => fa.facultyId === fac.id);
              return (
                <Card key={fac.id} className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#172554] text-sm font-bold text-white">
                      {fac.avatarInitials}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#172554]">{fac.fullName}</h3>
                      <p className="text-xs font-medium text-[#3156D9]">{fac.specialization}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#475569]">{fac.bio}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-3">
                    {assignments.map((a) => {
                      const b = db.batches.find((x) => x.id === a.batchId);
                      const s = db.subjects.find((x) => x.id === a.subjectId);
                      return (
                        <Badge key={a.id} tone="neutral">
                          {b?.code} · {s?.code}
                        </Badge>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS (DEMO) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#172554]">What learners experience</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Illustrative sample feedback for demonstration purposes — not verified external reviews.
            </p>
          </div>
          <Badge tone="neutral">Sample testimonials</Badge>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {demoTestimonials.map((item) => (
            <Card key={item.name} className="p-5">
              <p className="text-sm leading-relaxed text-[#334155]">“{item.quote}”</p>
              <div className="mt-4 border-t border-[#E2E8F0] pt-3">
                <p className="text-xs font-bold text-[#172554]">{item.name}</p>
                <p className="text-[11px] text-[#64748B]">{item.batch}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-[#172554]">Frequently asked questions</h2>
          <div className="mt-6 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-bold text-[#172554]">{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm leading-relaxed text-[#475569]">{faq.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTACT / INQUIRY */}
      <section id="inquiry" className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <Badge tone="blue" className="mb-3">
              For coaching institute owners
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-[#172554]">
              Request a branded deployment from iWAAT
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              Want this LMS launched with your institute logo, custom domain, Supabase PostgreSQL database, private PDF storage, and YouTube live workflows? Submit a demo inquiry below.
            </p>
            <div className="mt-6 space-y-3 text-sm text-[#334155]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4.5 w-4.5 text-[#16A34A]" />
                <span>No fake payment checkout — honest inquiry-only flow</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Users className="h-4.5 w-4.5 text-[#3156D9]" />
                <span>Multi-role access: Super Admin, Faculty, and Students</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Card className="p-6">
              {inquirySent ? (
                <div className="py-6 text-center">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#172554]">Inquiry recorded in demo mode</h3>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Your request was stored locally in the browser demo state (no external email sent).
                  </p>
                  <Button variant="outline" size="sm" className="mt-4" onClick={() => setInquirySent(false)}>
                    Submit another inquiry
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor="inq-name" required>
                        Full name
                      </FieldLabel>
                      <Input
                        id="inq-name"
                        required
                        placeholder="e.g. Siddharth Mishra"
                        value={inquiryForm.fullName}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, fullName: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="inq-phone" required>
                        Phone number
                      </FieldLabel>
                      <Input
                        id="inq-phone"
                        required
                        placeholder="+91 98765 00000"
                        value={inquiryForm.phone}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor="inq-email">Email</FieldLabel>
                      <Input
                        id="inq-email"
                        type="email"
                        placeholder="you@institute.com"
                        value={inquiryForm.email}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="inq-batch">Interested batch / track</FieldLabel>
                      <Select
                        id="inq-batch"
                        value={inquiryForm.targetBatchId}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, targetBatchId: e.target.value })}
                      >
                        {publishedBatches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                  <div>
                    <FieldLabel htmlFor="inq-msg">Message</FieldLabel>
                    <Textarea
                      id="inq-msg"
                      rows={3}
                      placeholder="Tell us your student count, exam focus, or desired launch timeline."
                      value={inquiryForm.message}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#64748B]">Demo inquiry — stored locally, no spam.</span>
                    <Button type="submit" variant="primary">
                      Submit inquiry
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
};
