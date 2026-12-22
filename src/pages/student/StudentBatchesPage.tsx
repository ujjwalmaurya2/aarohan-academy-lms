import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  History,
  Layers,
  Lock,
  Play,
  PlayCircle,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  Badge,
  Button,
  Card,
  ClassStatusBadge,
  EmptyState,
  PageHeader,
  SubjectIcon,
} from '../../components/ui';
import { BatchBanner } from '../../components/ui/BatchBanner';
import { PdfViewerModal } from '../../components/materials/PdfViewerModal';
import { formatDateOnlyIST, formatDateTimeIST, formatFileSize, formatRelativeTime } from '../../lib/utils';
import type { LiveClass, PracticeSet, StudyMaterial } from '../../types/lms';

const AccessDeniedBatch: React.FC<{ reason: string }> = ({ reason }) => (
  <div className="mx-auto max-w-2xl py-10">
    <Card className="border-[#DC2626]/30 p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC2626]">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-bold text-[#172554]">Access denied</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#475569]">{reason}</p>
      <Link to="/student/batches" className="mt-6 inline-flex">
        <Button variant="primary" size="sm">
          Back to my batches
        </Button>
      </Link>
    </Card>
  </div>
);

/** Reusable horizontal PW-style tab strip */
const SectionTabs: React.FC<{
  tabs: Array<{ key: string; label: string; count?: number; icon: React.ComponentType<{ className?: string }> }>;
  active: string;
  onChange: (key: string) => void;
}> = ({ tabs, active, onChange }) => (
  <div
    role="tablist"
    aria-label="Batch content sections"
    className="-mx-1 flex items-center gap-1.5 overflow-x-auto border-b border-[#E2E8F0] px-1 pb-2.5"
  >
    {tabs.map((t) => {
      const Icon = t.icon;
      const isActive = active === t.key;
      return (
        <button
          key={t.key}
          role="tab"
          aria-selected={isActive}
          type="button"
          onClick={() => onChange(t.key)}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
            isActive
              ? 'border-[#3156D9] bg-[#3156D9] text-white'
              : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#172554]'
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
          <span>{t.label}</span>
          {typeof t.count === 'number' && (
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                isActive ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              {t.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

/** Reusable Class Cards Grid */
const LectureGrid: React.FC<{ classes: LiveClass[]; showSubject?: boolean }> = ({ classes, showSubject }) => {
  const { db } = useData();
  if (classes.length === 0) {
    return (
      <EmptyState
        icon={<Radio className="h-5 w-5" />}
        title="No lectures yet"
        description="Published live streams and recorded lectures will appear here."
      />
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {classes.map((cls) => {
        const subject = db.subjects.find((s) => s.id === cls.subjectId);
        const chapter = db.chapters.find((c) => c.id === cls.chapterId);
        const faculty = db.users.find((u) => u.id === cls.facultyId);
        return (
          <Card key={cls.id} className="flex flex-col p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ClassStatusBadge status={cls.adminStatus} />
              {showSubject && subject && <Badge tone="neutral">{subject.name}</Badge>}
            </div>
            <h3 className="mt-3 text-sm font-bold text-[#172554]">{cls.title}</h3>
            <p className="mt-1 text-[11px] font-medium text-[#3156D9]">{chapter?.title}</p>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-[#475569]">{cls.description}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
              <div className="text-[11px] text-[#64748B]">
                <p className="flex items-center gap-1 font-medium text-[#334155]">
                  <Calendar className="h-3.5 w-3.5 text-[#3156D9]" />
                  {formatDateTimeIST(cls.scheduledStartAt)} IST
                </p>
                <p className="mt-0.5">{faculty?.fullName}</p>
              </div>
              <Link to={`/student/classes/${cls.id}`}>
                <Button size="sm" variant={cls.adminStatus === 'live' ? 'danger' : 'primary'}>
                  <PlayCircle className="h-4 w-4" />
                  {cls.adminStatus === 'live' ? 'Join live' : cls.adminStatus === 'completed' ? 'Watch' : 'Open'}
                </Button>
              </Link>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

/** Reusable Practice Set Grid (DPP / PYQ / MCQ & Tests) */
const PracticeSetGrid: React.FC<{ sets: PracticeSet[]; emptyTitle: string; emptyDesc: string }> = ({
  sets,
  emptyTitle,
  emptyDesc,
}) => {
  const { user } = useAuth();
  const { db } = useData();
  if (sets.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardCheck className="h-5 w-5" />}
        title={emptyTitle}
        description={emptyDesc}
      />
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {sets.map((set) => {
        const subject = db.subjects.find((s) => s.id === set.subjectId);
        const chapter = db.chapters.find((c) => c.id === set.chapterId);
        const attempt = user
          ? db.attempts.find((a) => a.studentId === user.id && a.practiceSetId === set.id)
          : undefined;
        return (
          <Card key={set.id} className="flex flex-col p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={set.category === 'pyq' ? 'violet' : set.category === 'dpp' ? 'amber' : 'blue'}>
                  {set.category === 'pyq' ? 'Sample PYQ' : set.category === 'dpp' ? 'DPP' : 'MCQ / Test'}
                </Badge>
                <Badge tone="neutral">{subject?.name}</Badge>
              </div>
              {attempt && (
                <Badge tone="green">
                  <CheckCircle2 className="h-3 w-3" /> {attempt.score}/{attempt.maxScore}
                </Badge>
              )}
            </div>
            <h3 className="mt-3 text-sm font-bold text-[#172554]">{set.title}</h3>
            {chapter && <p className="mt-0.5 text-[11px] font-medium text-[#3156D9]">{chapter.title}</p>}
            <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#475569]">{set.description}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-3 tabular-nums">
                <span>{set.questionIds.length} Qs</span>
                <span>{set.totalMarks} marks</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {set.durationMinutes} min
                </span>
                {set.dueDate && <span>Due {formatDateOnlyIST(set.dueDate)}</span>}
              </span>
              <Link to={`/student/practice/${set.id}`}>
                <Button size="sm" variant="primary">
                  <Play className="h-3.5 w-3.5" />
                  {attempt ? 'Review / retry' : 'Start'}
                </Button>
              </Link>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

/** Reusable PDF Notes Grid */
const MaterialsGrid: React.FC<{
  materials: StudyMaterial[];
  onOpenPdf: (m: StudyMaterial) => void;
}> = ({ materials, onOpenPdf }) => {
  const { user } = useAuth();
  const { db, toggleResourceProgress } = useData();
  if (materials.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="h-5 w-5" />}
        title="No PDF notes yet"
        description="Handouts, worksheets, and notes assigned here will appear when published."
      />
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {materials.map((mat) => {
        const subject = db.subjects.find((s) => s.id === mat.subjectId);
        const chapter = db.chapters.find((c) => c.id === mat.chapterId);
        const prog = user
          ? db.progress.find((p) => p.userId === user.id && p.resourceType === 'material' && p.resourceId === mat.id)
          : undefined;
        return (
          <Card key={mat.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                <FileText className="h-5 w-5" />
              </div>
              <div className="flex items-center gap-1.5">
                {prog?.completed && <Badge tone="green">Read</Badge>}
                {!mat.allowDownload && (
                  <Badge tone="amber">
                    <Lock className="h-3 w-3" /> View only
                  </Badge>
                )}
                <button
                  type="button"
                  aria-label={prog?.bookmarked ? 'Remove bookmark' : 'Bookmark material'}
                  onClick={() =>
                    user &&
                    toggleResourceProgress(user.id, 'material', mat.id, { bookmarked: !prog?.bookmarked })
                  }
                  className={`rounded-lg p-1.5 ${
                    prog?.bookmarked
                      ? 'bg-[#EEF2FF] text-[#3156D9]'
                      : 'text-[#94A3B8] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <Bookmark className="h-4 w-4" fill={prog?.bookmarked ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>
            <h3 className="mt-3 text-sm font-bold text-[#172554]">{mat.title}</h3>
            <p className="mt-0.5 text-[11px] font-medium text-[#3156D9]">
              {subject?.name} {chapter ? `· ${chapter.title}` : ''}
            </p>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-[#475569]">{mat.description}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
              <span className="text-[11px] text-[#64748B]">
                {formatFileSize(mat.fileSizeBytes)} · {formatDateOnlyIST(mat.createdAt)}
              </span>
              <Button size="sm" variant="primary" onClick={() => onOpenPdf(mat)}>
                Open PDF
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

/** Reusable PYQ Questions List */
const PyqQuestionsList: React.FC<{ batchId: string; subjectId?: string; chapterId?: string }> = ({
  batchId,
  subjectId,
  chapterId,
}) => {
  const { db } = useData();
  const questions = db.questions.filter((q) => {
    if (!q.isPyq || !q.isPublished) return false;
    if (!q.batchIds.includes(batchId)) return false;
    if (subjectId && q.subjectId !== subjectId) return false;
    if (chapterId && q.chapterId !== chapterId) return false;
    return true;
  });

  if (questions.length === 0) return null;

  return (
    <div className="space-y-3 pt-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold text-[#172554]">Individual Sample PYQ Bank</h3>
        <Badge tone="violet">Sample demonstration questions</Badge>
      </div>
      {questions.map((q) => (
        <Card key={q.id} className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="violet">
              {q.pyqExamName} · {q.pyqYear}
            </Badge>
            <Badge tone="neutral">{q.difficulty}</Badge>
            <span className="text-xs text-[#64748B]">{q.topicTag}</span>
          </div>
          <p className="mt-3 text-sm font-semibold text-[#172554]">{q.prompt}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {q.options.map((opt) => (
              <div
                key={opt.id}
                className={`rounded-lg border px-3 py-2 text-xs ${
                  q.correctOptionIds.includes(opt.id)
                    ? 'border-[#16A34A] bg-[#DCFCE7]/50 font-semibold text-[#166534]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                }`}
              >
                <span className="mr-1.5 font-bold uppercase">{opt.id}.</span>
                {opt.text}
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-lg bg-[#F8FAFC] p-3 text-xs text-[#334155]">
            <strong className="text-[#172554]">Explanation:</strong> {q.explanation}
          </p>
        </Card>
      ))}
    </div>
  );
};

// =============================================================================
// LEVEL 1: /student/batches — Enrolled Batch Cards (PW Style)
// =============================================================================
export const StudentBatchesPage: React.FC = () => {
  const { user } = useAuth();
  const {
    db,
    getAccessibleBatchesForUser,
    getVisibleLiveClasses,
    getVisibleMaterials,
    getVisiblePracticeSets,
  } = useData();

  const batches = getAccessibleBatchesForUser(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My batches"
        description="Open your enrolled batch to access its subjects, chapters, live & recorded classes, DPPs, PYQs, MCQs, and PDF notes in one structured workspace."
        meta={
          <Badge tone="green">
            <Lock className="h-3 w-3" /> Strict batch isolation active
          </Badge>
        }
        actions={
          <Link to="/student/explore-batches">
            <Button size="sm" variant="outline">
              Explore more batches
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      {batches.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="No enrolled batches yet"
          description="Ask your institute administrator to enroll your account into a batch."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {batches.map((batch) => {
            const subCount = db.batchSubjects.filter((bs) => bs.batchId === batch.id).length;
            const classes = getVisibleLiveClasses(user, batch.id);
            const liveNow = classes.some((c) => c.adminStatus === 'live');
            const matsCount = getVisibleMaterials(user, batch.id).length;
            const sets = getVisiblePracticeSets(user, batch.id);
            const dppCount = sets.filter((s) => s.category === 'dpp').length;
            const pyqCount = sets.filter((s) => s.category === 'pyq').length;

            return (
              <Link
                key={batch.id}
                to={`/student/batches/${batch.id}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-[#3156D9]"
              >
                <BatchBanner
                  batchId={batch.id}
                  examCategory={batch.examCategory}
                  accentColor={batch.accentColor}
                  code={batch.code}
                  aspectClassName="aspect-[16/8.5]"
                />
                <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-md px-2.5 py-1 text-xs font-bold text-white"
                    style={{ backgroundColor: batch.accentColor }}
                  >
                    {batch.code}
                  </span>
                  {liveNow ? (
                    <Badge tone="red">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                      Live now
                    </Badge>
                  ) : (
                    <Badge tone="neutral">{batch.examCategory}</Badge>
                  )}
                </div>

                <h2 className="mt-4 text-lg font-bold text-[#172554] group-hover:text-[#3156D9]">
                  {batch.name}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#64748B]">{batch.scheduleSummary}</p>
                <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[#475569]">{batch.description}</p>

                <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#E2E8F0] py-3 text-center">
                  <div>
                    <p className="text-sm font-bold text-[#172554] tabular-nums">{subCount}</p>
                    <p className="text-[11px] text-[#64748B]">Subjects</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#172554] tabular-nums">{classes.length}</p>
                    <p className="text-[11px] text-[#64748B]">Classes</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#172554] tabular-nums">{matsCount}</p>
                    <p className="text-[11px] text-[#64748B]">PDFs</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs">
                  <span className="text-[#64748B]">
                    {dppCount} DPPs · {pyqCount} PYQ sets
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#3156D9]">
                    Open batch
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

// =============================================================================
// LEVEL 2: /student/batches/:batchId — Batch Workspace (Subject Boxes + Tabs)
// =============================================================================
export const StudentBatchDetailPage: React.FC = () => {
  const { batchId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const {
    db,
    canUserAccessBatch,
    getVisibleChapters,
    getVisibleLiveClasses,
    getVisibleMaterials,
    getVisiblePracticeSets,
    getVisibleAnnouncements,
    toggleResourceProgress,
  } = useData();
  const [activePdf, setActivePdf] = useState<StudyMaterial | null>(null);

  const batch = db.batches.find((b) => b.id === batchId);
  if (!batch) {
    return <AccessDeniedBatch reason="This batch could not be found." />;
  }
  if (!canUserAccessBatch(user, batch.id)) {
    return (
      <AccessDeniedBatch
        reason={`Access denied by batch isolation: you are not enrolled in ${batch.name}.`}
      />
    );
  }

  const activeTab = searchParams.get('tab') ?? 'subjects';
  const setTab = (tab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const subjectLinks = useMemo(
    () =>
      db.batchSubjects
        .filter((bs) => bs.batchId === batch.id)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((bs) => db.subjects.find((s) => s.id === bs.subjectId))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [db.batchSubjects, db.subjects, batch.id]
  );

  const classes = getVisibleLiveClasses(user, batch.id);
  const materials = getVisibleMaterials(user, batch.id);
  const sets = getVisiblePracticeSets(user, batch.id);
  const dpps = sets.filter((s) => s.category === 'dpp');
  const pyqSets = sets.filter((s) => s.category === 'pyq');
  const mcqSets = sets.filter((s) => s.category !== 'dpp' && s.category !== 'pyq');
  const announcements = getVisibleAnnouncements(user).filter(
    (a) => a.batchIds.length === 0 || a.batchIds.includes(batch.id)
  );
  const liveNow = classes.find((c) => c.adminStatus === 'live');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link to="/student/batches" className="inline-flex items-center gap-1 font-semibold text-[#3156D9] hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" />
          My Batches
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#172554]">{batch.name}</span>
      </div>

      {/* Batch Header Card */}
      <Card className="overflow-hidden">
        <div className="grid items-center md:grid-cols-[240px_1fr]">
          <BatchBanner
            batchId={batch.id}
            examCategory={batch.examCategory}
            accentColor={batch.accentColor}
            code={batch.code}
            aspectClassName="aspect-[16/9] md:aspect-auto md:h-full"
            className="border-b md:border-r md:border-b-0"
          />
          <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-md px-2.5 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: batch.accentColor }}
                >
                  {batch.code}
                </span>
                <Badge tone="neutral">{batch.examCategory}</Badge>
                <Badge tone="green">
                  <Lock className="h-3 w-3" /> Isolated workspace
                </Badge>
              </div>
              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#172554]">{batch.name}</h1>
              <p className="mt-1 text-xs text-[#64748B]">{batch.scheduleSummary} · Session {batch.session}</p>
            </div>
            {liveNow && (
              <Link to={`/student/classes/${liveNow.id}`} className="shrink-0">
                <Button variant="danger" size="sm">
                  <Radio className="h-4 w-4" />
                  Join live class
                </Button>
              </Link>
            )}
          </div>
        </div>
      </Card>

      {/* PW-Style Batch Tabs */}
      <SectionTabs
        active={activeTab}
        onChange={setTab}
        tabs={[
          { key: 'subjects', label: 'All Subjects', count: subjectLinks.length, icon: Layers },
          { key: 'live', label: 'Live & Recorded', count: classes.length, icon: Radio },
          { key: 'dpp', label: 'DPP', count: dpps.length, icon: ClipboardCheck },
          { key: 'pyq', label: 'PYQ', count: pyqSets.length, icon: History },
          { key: 'mcq', label: 'MCQ & Tests', count: mcqSets.length, icon: BookOpen },
          { key: 'notes', label: 'PDF & Notes', count: materials.length, icon: FileText },
          { key: 'notices', label: 'Notices', count: announcements.length, icon: Bell },
        ]}
      />

      {/* Tab Content */}
      {activeTab === 'subjects' && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {subjectLinks.map((sub) => {
            const subChapters = getVisibleChapters(user, batch.id, sub.id);
            const subClasses = classes.filter((c) => c.subjectId === sub.id);
            const subMaterials = materials.filter((m) => m.subjectId === sub.id);
            const subDpps = dpps.filter((s) => s.subjectId === sub.id);
            const subPyqs = pyqSets.filter((s) => s.subjectId === sub.id);
            const hasLive = subClasses.some((c) => c.adminStatus === 'live');
            const facultyAssignment = db.batchSubjects.find(
              (bs) => bs.batchId === batch.id && bs.subjectId === sub.id
            );
            const faculty = db.users.find((u) => u.id === facultyAssignment?.facultyId);

            return (
              <Link
                key={sub.id}
                to={`/student/batches/${batch.id}/subjects/${sub.id}`}
                className="group flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-[#3156D9]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: sub.accentColor }}
                  >
                    <SubjectIcon iconKey={sub.iconKey} className="h-6 w-6" />
                  </div>
                  {hasLive ? (
                    <Badge tone="red">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                      Live
                    </Badge>
                  ) : (
                    <Badge tone="neutral">{sub.code}</Badge>
                  )}
                </div>

                <h2 className="mt-4 text-lg font-bold text-[#172554] group-hover:text-[#3156D9]">
                  {sub.name}
                </h2>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-[#64748B]">
                  {sub.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge tone="blue">{subChapters.length} Chapters</Badge>
                  <Badge tone="neutral">{subClasses.length} Classes</Badge>
                  <Badge tone="green">{subMaterials.length} Notes</Badge>
                  {subDpps.length > 0 && <Badge tone="amber">{subDpps.length} DPP</Badge>}
                  {subPyqs.length > 0 && <Badge tone="violet">{subPyqs.length} PYQ</Badge>}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs">
                  <span className="truncate text-[#64748B]">{faculty?.fullName ?? 'Assigned faculty'}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[#3156D9]">
                    Open box
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {activeTab === 'live' && <LectureGrid classes={classes} showSubject />}
      {activeTab === 'dpp' && (
        <PracticeSetGrid
          sets={dpps}
          emptyTitle="No DPPs in this batch yet"
          emptyDesc="Daily practice problems assigned to this batch will appear here."
        />
      )}
      {activeTab === 'pyq' && (
        <div className="space-y-6">
          <PracticeSetGrid
            sets={pyqSets}
            emptyTitle="No PYQ sets in this batch yet"
            emptyDesc="Sample previous-year question sets assigned to this batch will appear here."
          />
          <PyqQuestionsList batchId={batch.id} />
        </div>
      )}
      {activeTab === 'mcq' && (
        <PracticeSetGrid
          sets={mcqSets}
          emptyTitle="No mock tests or MCQs in this batch yet"
          emptyDesc="Timed mock tests and chapter MCQ sets assigned to this batch will appear here."
        />
      )}
      {activeTab === 'notes' && <MaterialsGrid materials={materials} onOpenPdf={setActivePdf} />}
      {activeTab === 'notices' && (
        <div className="space-y-3">
          {announcements.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="No batch notices"
              description="Announcements posted for this batch will appear here."
            />
          ) : (
            announcements.map((ann) => (
              <Card key={ann.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={ann.category === 'live_class' ? 'red' : 'blue'}>
                    {ann.category.replace('_', ' ')}
                  </Badge>
                  <span className="text-xs text-[#64748B]">{formatRelativeTime(ann.createdAt)}</span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-[#172554]">{ann.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475569]">{ann.body}</p>
              </Card>
            ))
          )}
        </div>
      )}

      <PdfViewerModal
        material={activePdf}
        onClose={() => setActivePdf(null)}
        isCompleted={Boolean(
          user && activePdf && db.progress.some((p) => p.userId === user.id && p.resourceId === activePdf.id && p.completed)
        )}
        onToggleComplete={() => {
          if (!user || !activePdf) return;
          const current = db.progress.some((p) => p.userId === user.id && p.resourceId === activePdf.id && p.completed);
          toggleResourceProgress(user.id, 'material', activePdf.id, { completed: !current });
        }}
      />
    </div>
  );
};

// =============================================================================
// LEVEL 3: /student/batches/:batchId/subjects/:subjectId — Subject Box View
// =============================================================================
export const StudentSubjectDetailPage: React.FC = () => {
  const { batchId = '', subjectId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const {
    db,
    canUserAccessBatch,
    getVisibleChapters,
    getVisibleLiveClasses,
    getVisibleMaterials,
    getVisiblePracticeSets,
    toggleResourceProgress,
  } = useData();
  const [activePdf, setActivePdf] = useState<StudyMaterial | null>(null);

  const batch = db.batches.find((b) => b.id === batchId);
  const subject = db.subjects.find((s) => s.id === subjectId);
  if (!batch || !subject) {
    return <AccessDeniedBatch reason="The requested subject box could not be found." />;
  }
  if (!canUserAccessBatch(user, batch.id)) {
    return (
      <AccessDeniedBatch
        reason={`Access denied: ${subject.name} in ${batch.name} is restricted to enrolled students.`}
      />
    );
  }

  const activeTab = searchParams.get('tab') ?? 'chapters';
  const setTab = (tab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const chapters = getVisibleChapters(user, batch.id, subject.id);
  const classes = getVisibleLiveClasses(user, batch.id).filter((c) => c.subjectId === subject.id);
  const materials = getVisibleMaterials(user, batch.id).filter((m) => m.subjectId === subject.id);
  const sets = getVisiblePracticeSets(user, batch.id).filter((s) => s.subjectId === subject.id);
  const dpps = sets.filter((s) => s.category === 'dpp');
  const pyqSets = sets.filter((s) => s.category === 'pyq');
  const mcqSets = sets.filter((s) => s.category !== 'dpp' && s.category !== 'pyq');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link to="/student/batches" className="font-semibold text-[#3156D9] hover:underline">
          My Batches
        </Link>
        <span>/</span>
        <Link to={`/student/batches/${batch.id}`} className="font-semibold text-[#3156D9] hover:underline">
          {batch.code}
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#172554]">{subject.name}</span>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: subject.accentColor }}
          >
            <SubjectIcon iconKey={subject.iconKey} className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{batch.code}</Badge>
              <Badge tone="neutral">{subject.code}</Badge>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172554]">{subject.name}</h1>
            <p className="mt-0.5 text-xs text-[#64748B]">{subject.description}</p>
          </div>
        </div>
      </Card>

      <SectionTabs
        active={activeTab}
        onChange={setTab}
        tabs={[
          { key: 'chapters', label: 'Chapters', count: chapters.length, icon: Layers },
          { key: 'lectures', label: 'Lectures', count: classes.length, icon: Radio },
          { key: 'dpp', label: 'DPP', count: dpps.length, icon: ClipboardCheck },
          { key: 'pyq', label: 'PYQ', count: pyqSets.length, icon: History },
          { key: 'mcq', label: 'MCQ & Tests', count: mcqSets.length, icon: BookOpen },
          { key: 'notes', label: 'Notes & PDFs', count: materials.length, icon: FileText },
        ]}
      />

      {activeTab === 'chapters' && (
        chapters.length === 0 ? (
          <EmptyState
            icon={<Layers className="h-5 w-5" />}
            title="No published chapters yet"
            description="When faculty publish chapters under this subject, they will appear here as clickable boxes."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {chapters.map((ch) => {
              const chClasses = classes.filter((c) => c.chapterId === ch.id);
              const chMats = materials.filter((m) => m.chapterId === ch.id);
              const chDpps = dpps.filter((s) => s.chapterId === ch.id);
              const chPyqs = pyqSets.filter((s) => s.chapterId === ch.id);
              const hasLive = chClasses.some((c) => c.adminStatus === 'live');
              return (
                <Link
                  key={ch.id}
                  to={`/student/batches/${batch.id}/subjects/${subject.id}/chapters/${ch.id}`}
                  className="group flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-[#3156D9]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#3156D9]">{ch.moduleName}</span>
                    {hasLive && (
                      <Badge tone="red">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                        Live
                      </Badge>
                    )}
                  </div>
                  <h2 className="mt-2 text-base font-bold text-[#172554] group-hover:text-[#3156D9]">
                    {ch.title}
                  </h2>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#64748B]">{ch.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-3">
                    <Badge tone="neutral">{chClasses.length} Lectures</Badge>
                    <Badge tone="green">{chMats.length} PDFs</Badge>
                    {chDpps.length > 0 && <Badge tone="amber">{chDpps.length} DPP</Badge>}
                    {chPyqs.length > 0 && <Badge tone="violet">{chPyqs.length} PYQ</Badge>}
                  </div>
                </Link>
              );
            })}
          </div>
        )
      )}

      {activeTab === 'lectures' && <LectureGrid classes={classes} />}
      {activeTab === 'dpp' && (
        <PracticeSetGrid
          sets={dpps}
          emptyTitle={`No ${subject.name} DPPs yet`}
          emptyDesc="Daily practice problems for this subject will appear here."
        />
      )}
      {activeTab === 'pyq' && (
        <div className="space-y-6">
          <PracticeSetGrid
            sets={pyqSets}
            emptyTitle={`No ${subject.name} PYQ sets yet`}
            emptyDesc="Sample previous-year question sets for this subject will appear here."
          />
          <PyqQuestionsList batchId={batch.id} subjectId={subject.id} />
        </div>
      )}
      {activeTab === 'mcq' && (
        <PracticeSetGrid
          sets={mcqSets}
          emptyTitle={`No ${subject.name} MCQ tests yet`}
          emptyDesc="Timed MCQ tests for this subject will appear here."
        />
      )}
      {activeTab === 'notes' && <MaterialsGrid materials={materials} onOpenPdf={setActivePdf} />}

      <PdfViewerModal
        material={activePdf}
        onClose={() => setActivePdf(null)}
        isCompleted={Boolean(
          user && activePdf && db.progress.some((p) => p.userId === user.id && p.resourceId === activePdf.id && p.completed)
        )}
        onToggleComplete={() => {
          if (!user || !activePdf) return;
          const current = db.progress.some((p) => p.userId === user.id && p.resourceId === activePdf.id && p.completed);
          toggleResourceProgress(user.id, 'material', activePdf.id, { completed: !current });
        }}
      />
    </div>
  );
};

// =============================================================================
// LEVEL 4: /student/batches/:batchId/subjects/:subjectId/chapters/:chapterId
// =============================================================================
export const StudentChapterDetailPage: React.FC = () => {
  const { batchId = '', subjectId = '', chapterId = '' } = useParams();
  const { user } = useAuth();
  const {
    db,
    canUserAccessBatch,
    getVisibleLiveClasses,
    getVisibleMaterials,
    getVisiblePracticeSets,
    toggleResourceProgress,
  } = useData();
  const [tab, setTab] = useState<'all' | 'lectures' | 'notes' | 'dpp' | 'pyq' | 'mcq'>('all');
  const [activePdf, setActivePdf] = useState<StudyMaterial | null>(null);

  const batch = db.batches.find((b) => b.id === batchId);
  const subject = db.subjects.find((s) => s.id === subjectId);
  const chapter = db.chapters.find((c) => c.id === chapterId && c.batchId === batchId && c.subjectId === subjectId);

  if (!batch || !subject || !chapter) {
    return <AccessDeniedBatch reason="The requested chapter could not be found." />;
  }
  if (!canUserAccessBatch(user, batch.id)) {
    return (
      <AccessDeniedBatch
        reason={`Access denied: this chapter belongs to ${batch.name}.`}
      />
    );
  }

  const classes = getVisibleLiveClasses(user, batch.id).filter((c) => c.chapterId === chapter.id);
  const materials = getVisibleMaterials(user, batch.id).filter((m) => m.chapterId === chapter.id);
  const sets = getVisiblePracticeSets(user, batch.id).filter((s) => s.chapterId === chapter.id);
  const dpps = sets.filter((s) => s.category === 'dpp');
  const pyqSets = sets.filter((s) => s.category === 'pyq');
  const mcqSets = sets.filter((s) => s.category !== 'dpp' && s.category !== 'pyq');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link to="/student/batches" className="font-semibold text-[#3156D9] hover:underline">
          My Batches
        </Link>
        <span>/</span>
        <Link to={`/student/batches/${batch.id}`} className="font-semibold text-[#3156D9] hover:underline">
          {batch.code}
        </Link>
        <span>/</span>
        <Link
          to={`/student/batches/${batch.id}/subjects/${subject.id}`}
          className="font-semibold text-[#3156D9] hover:underline"
        >
          {subject.name}
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#172554]">{chapter.title}</span>
      </div>

      <Card className="p-5 sm:p-6">
        <p className="text-xs font-bold text-[#3156D9]">{chapter.moduleName}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#172554]">{chapter.title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{chapter.description}</p>
        {chapter.learningObjectives.length > 0 && (
          <ul className="mt-4 grid gap-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#334155] sm:grid-cols-2">
            {chapter.learningObjectives.map((obj) => (
              <li key={obj} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <SectionTabs
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'all', label: 'All Content', icon: Layers },
          { key: 'lectures', label: 'Lectures', count: classes.length, icon: Radio },
          { key: 'notes', label: 'Notes & PDFs', count: materials.length, icon: FileText },
          { key: 'dpp', label: 'DPP', count: dpps.length, icon: ClipboardCheck },
          { key: 'pyq', label: 'PYQ', count: pyqSets.length, icon: History },
          { key: 'mcq', label: 'MCQ & Tests', count: mcqSets.length, icon: BookOpen },
        ]}
      />

      {(tab === 'all' || tab === 'lectures') && (
        <div className="space-y-3">
          {tab === 'all' && <h2 className="text-sm font-bold text-[#172554]">Live & Recorded Lectures</h2>}
          <LectureGrid classes={classes} />
        </div>
      )}

      {(tab === 'all' || tab === 'notes') && (
        <div className="space-y-3">
          {tab === 'all' && <h2 className="text-sm font-bold text-[#172554]">PDF Notes & Handouts</h2>}
          <MaterialsGrid materials={materials} onOpenPdf={setActivePdf} />
        </div>
      )}

      {(tab === 'all' || tab === 'dpp') && (
        <div className="space-y-3">
          {tab === 'all' && <h2 className="text-sm font-bold text-[#172554]">Daily Practice Problems (DPP)</h2>}
          <PracticeSetGrid
            sets={dpps}
            emptyTitle="No DPPs attached to this chapter"
            emptyDesc="Chapter DPPs will appear here once published."
          />
        </div>
      )}

      {(tab === 'all' || tab === 'pyq') && (
        <div className="space-y-4">
          {tab === 'all' && <h2 className="text-sm font-bold text-[#172554]">Previous Year Questions (PYQ)</h2>}
          <PracticeSetGrid
            sets={pyqSets}
            emptyTitle="No PYQ sets attached to this chapter"
            emptyDesc="Sample chapter PYQs will appear here once published."
          />
          <PyqQuestionsList batchId={batch.id} subjectId={subject.id} chapterId={chapter.id} />
        </div>
      )}

      {(tab === 'all' || tab === 'mcq') && tab !== 'all' && (
        <PracticeSetGrid
          sets={mcqSets}
          emptyTitle="No extra MCQ tests attached to this chapter"
          emptyDesc="Chapter-specific timed MCQ tests will appear here once published."
        />
      )}

      <PdfViewerModal
        material={activePdf}
        onClose={() => setActivePdf(null)}
        isCompleted={Boolean(
          user && activePdf && db.progress.some((p) => p.userId === user.id && p.resourceId === activePdf.id && p.completed)
        )}
        onToggleComplete={() => {
          if (!user || !activePdf) return;
          const current = db.progress.some((p) => p.userId === user.id && p.resourceId === activePdf.id && p.completed);
          toggleResourceProgress(user.id, 'material', activePdf.id, { completed: !current });
        }}
      />
    </div>
  );
};
