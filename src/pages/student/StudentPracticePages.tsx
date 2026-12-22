import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { QuizRunner } from '../../components/practice/QuizRunner';
import { Badge, Button, Card, EmptyState, PageHeader, Select } from '../../components/ui';
import { formatDateOnlyIST } from '../../lib/utils';

export const StudentPracticeHub: React.FC = () => {
  const { user } = useAuth();
  const { db, getVisiblePracticeSets } = useData();
  const [filterCat, setFilterCat] = useState<'all' | 'dpp' | 'pyq' | 'mock_test'>('all');

  const sets = getVisiblePracticeSets(user);
  const filtered = sets.filter((s) => (filterCat === 'all' ? true : s.category === filterCat));

  return (
    <div className="space-y-6">
      <PageHeader
        title="MCQ practice & test series"
        description="Attempt timed chapter practice, DPPs, sample PYQ sets, and sectional mock tests assigned to your batch."
      />
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${sets.length})` },
          { key: 'dpp', label: 'Daily Practice (DPP)' },
          { key: 'pyq', label: 'Sample PYQ Sets' },
          { key: 'mock_test', label: 'Mock Tests' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilterCat(item.key as typeof filterCat)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
              filterCat === item.key
                ? 'border-[#3156D9] bg-[#3156D9] text-white'
                : 'border-[#E2E8F0] bg-white text-[#475569]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No practice sets available"
          description="Published tests and practice sets for your enrolled batch will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((set) => {
            const subject = db.subjects.find((s) => s.id === set.subjectId);
            const attempt = user
              ? db.attempts.find((a) => a.studentId === user.id && a.practiceSetId === set.id)
              : undefined;
            return (
              <Card key={set.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      tone={
                        set.category === 'pyq'
                          ? 'violet'
                          : set.category === 'dpp'
                            ? 'amber'
                            : 'blue'
                      }
                    >
                      {set.category === 'pyq'
                        ? 'Sample PYQ'
                        : set.category === 'dpp'
                          ? 'DPP'
                          : 'Mock test'}
                    </Badge>
                    <Badge tone="neutral">{subject?.name}</Badge>
                  </div>
                  {attempt && (
                    <Badge tone="green">
                      <CheckCircle2 className="h-3 w-3" />
                      Best: {attempt.score}/{attempt.maxScore}
                    </Badge>
                  )}
                </div>
                <h2 className="mt-3 text-base font-bold text-[#172554]">{set.title}</h2>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#475569]">{set.description}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-3 tabular-nums">
                    <span>{set.questionIds.length} Qs</span>
                    <span>{set.totalMarks} marks</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {set.durationMinutes} min
                    </span>
                  </span>
                  <Link to={`/student/practice/${set.id}`}>
                    <Button size="sm" variant="primary">
                      <Play className="h-3.5 w-3.5" />
                      {attempt ? 'Retake / review' : 'Start now'}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const StudentDppsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, getVisiblePracticeSets } = useData();
  const dpps = getVisiblePracticeSets(user).filter((s) => s.category === 'dpp');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Practice Problems (DPP)"
        description="Complete dated chapter-linked practice sets and track deadlines."
      />
      {dpps.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="No DPPs assigned yet"
          description="When faculty publish DPPs for your batch, they will appear here with deadlines."
        />
      ) : (
        <div className="space-y-3">
          {dpps.map((dpp) => {
            const subject = db.subjects.find((s) => s.id === dpp.subjectId);
            const chapter = db.chapters.find((c) => c.id === dpp.chapterId);
            const latestAttempt = user
              ? db.attempts.find((a) => a.studentId === user.id && a.practiceSetId === dpp.id)
              : undefined;
            const isOverdue = dpp.dueDate ? new Date(dpp.dueDate).getTime() < Date.now() : false;

            return (
              <Card key={dpp.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <Badge tone={latestAttempt ? 'green' : isOverdue ? 'red' : 'amber'}>
                      {latestAttempt ? 'Completed' : isOverdue ? 'Overdue' : 'Pending'}
                    </Badge>
                    <Badge tone="neutral">{subject?.name}</Badge>
                    {chapter && <span className="text-xs text-[#64748B]">{chapter.title}</span>}
                  </div>
                  <h2 className="text-base font-bold text-[#172554]">{dpp.title}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Due: {formatDateOnlyIST(dpp.dueDate)}
                    </span>
                    <span>{dpp.questionIds.length} questions</span>
                    <span>{dpp.totalMarks} marks</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {latestAttempt && (
                    <span className="text-sm font-bold text-[#16A34A] tabular-nums">
                      {latestAttempt.score}/{latestAttempt.maxScore}
                    </span>
                  )}
                  <Link to={`/student/practice/${dpp.id}`}>
                    <Button size="sm" variant={latestAttempt ? 'outline' : 'primary'}>
                      {latestAttempt ? 'Review / retry' : 'Start DPP'}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const StudentPyqsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, getAccessibleBatchesForUser, getVisiblePracticeSets } = useData();
  const [examFilter, setExamFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');

  const allowedBatchIds = new Set(getAccessibleBatchesForUser(user).map((b) => b.id));
  const pyqQuestions = useMemo(
    () =>
      db.questions.filter(
        (q) => q.isPyq && q.isPublished && q.batchIds.some((bid) => allowedBatchIds.has(bid))
      ),
    [db.questions, allowedBatchIds]
  );

  const exams = ['All', ...Array.from(new Set(pyqQuestions.map((q) => q.pyqExamName ?? 'General')))];
  const years = ['All', ...Array.from(new Set(pyqQuestions.map((q) => String(q.pyqYear ?? '—'))))];

  const filtered = pyqQuestions.filter((q) => {
    if (examFilter !== 'All' && (q.pyqExamName ?? 'General') !== examFilter) return false;
    if (yearFilter !== 'All' && String(q.pyqYear ?? '—') !== yearFilter) return false;
    if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
    return true;
  });

  const pyqSets = getVisiblePracticeSets(user).filter((s) => s.category === 'pyq');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Previous Year Question (PYQ) Library"
        description="Filter demonstration PYQ items by exam, year, and difficulty. All sample questions are explicitly labeled and are not reproduced official exam papers."
        meta={<Badge tone="violet">Sample PYQ demonstration content</Badge>}
      />

      {pyqSets.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {pyqSets.map((set) => (
            <Card key={set.id} className="flex items-center justify-between gap-4 border-[#9333EA]/25 bg-[#F3E8FF]/40 p-4">
              <div>
                <Badge tone="violet">Timed PYQ Set</Badge>
                <p className="mt-1.5 text-sm font-bold text-[#172554]">{set.title}</p>
                <p className="text-xs text-[#64748B]">
                  {set.questionIds.length} sample questions · {set.durationMinutes} min
                </p>
              </div>
              <Link to={`/student/practice/${set.id}`}>
                <Button size="sm" variant="primary">
                  Attempt set
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select value={examFilter} onChange={(e) => setExamFilter(e.target.value)} aria-label="Filter by exam">
            {exams.map((e) => (
              <option key={e} value={e}>
                {e === 'All' ? 'All exams' : e}
              </option>
            ))}
          </Select>
          <Select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} aria-label="Filter by year">
            {years.map((y) => (
              <option key={y} value={y}>
                {y === 'All' ? 'All years' : y}
              </option>
            ))}
          </Select>
          <Select value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)} aria-label="Filter by difficulty">
            <option value="All">All difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<History className="h-5 w-5" />}
          title="No sample PYQs match these filters"
          description="Clear filters to browse available questions assigned to your batch."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => (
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
              {q.pyqSourceNote && (
                <p className="mt-2 text-[11px] text-[#64748B]">{q.pyqSourceNote}</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export const PracticeAttemptPage: React.FC = () => {
  const { setId = '' } = useParams();
  const { user } = useAuth();
  const { db, checkPracticeSetAccess, submitPracticeAttempt } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const access = checkPracticeSetAccess(user, setId);

  if (!access.allowed || !access.item) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Card className="border-[#DC2626]/30 p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC2626]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#172554]">Practice set unavailable</h1>
          <p className="mt-2 text-sm text-[#475569]">{access.reason}</p>
          <Button variant="primary" size="sm" className="mt-5" onClick={() => navigate('/student/practice')}>
            Back to practice hub
          </Button>
        </Card>
      </div>
    );
  }

  const practiceSet = access.item;
  const setQuestions = practiceSet.questionIds
    .map((id) => db.questions.find((q) => q.id === id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  return (
    <div className="space-y-4">
      <Link
        to="/student/practice"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3156D9] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Exit to practice hub
      </Link>
      <QuizRunner
        practiceSet={practiceSet}
        questions={setQuestions}
        onSubmit={({ responses, startedAt, durationSeconds, autoSubmitted }) => {
          if (!user) return null;
          const attempt = submitPracticeAttempt({
            practiceSetId: practiceSet.id,
            studentId: user.id,
            responses,
            startedAt,
            durationSeconds,
            autoSubmitted,
          });
          if (attempt) {
            showToast(
              `Submitted: ${attempt.score}/${attempt.maxScore}`,
              'success',
              `Accuracy: ${attempt.accuracyPercent}% (authoritative score calculated)`
            );
          }
          return attempt;
        }}
        onExit={() => navigate('/student/practice')}
      />
    </div>
  );
};
