import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { PracticeSet, Question, TestAttempt } from '../../types/lms';
import type { SubmittedResponseMap } from '../../lib/scoring';
import { isResultReleased } from '../../lib/scoring';
import { cn, formatDurationTimer } from '../../lib/utils';
import { Badge, Button, Card, ConfirmDialog } from '../ui';

interface QuizRunnerProps {
  practiceSet: PracticeSet;
  questions: Question[];
  existingAttempt?: TestAttempt | null;
  onSubmit: (payload: {
    responses: SubmittedResponseMap;
    startedAt: string;
    durationSeconds: number;
    autoSubmitted: boolean;
  }) => TestAttempt | null;
  onExit: () => void;
}

export const QuizRunner: React.FC<QuizRunnerProps> = ({
  practiceSet,
  questions,
  existingAttempt,
  onSubmit,
  onExit,
}) => {
  const [phase, setPhase] = useState<'active' | 'result'>(existingAttempt ? 'result' : 'active');
  const [activeQuestions, setActiveQuestions] = useState<Question[]>(questions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<SubmittedResponseMap>({});
  const [secondsLeft, setSecondsLeft] = useState(practiceSet.durationMinutes * 60);
  const [startedAt, setStartedAt] = useState(() => new Date().toISOString());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resultAttempt, setResultAttempt] = useState<TestAttempt | null>(existingAttempt ?? null);
  const hasAutoSubmittedRef = useRef(false);

  const currentQuestion = activeQuestions[currentIndex];
  const currentResponse = currentQuestion ? responses[currentQuestion.id] : undefined;

  const finalizeSubmit = useCallback(
    (autoSubmitted: boolean) => {
      const elapsed = Math.max(1, practiceSet.durationMinutes * 60 - secondsLeft);
      const saved = onSubmit({
        responses,
        startedAt,
        durationSeconds: elapsed,
        autoSubmitted,
      });
      if (saved) {
        setResultAttempt(saved);
        setPhase('result');
      }
    },
    [onSubmit, practiceSet.durationMinutes, responses, secondsLeft, startedAt]
  );

  useEffect(() => {
    if (phase !== 'active') return;
    if (secondsLeft <= 0) {
      if (!hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true;
        finalizeSubmit(true);
      }
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, secondsLeft, finalizeSubmit]);

  const toggleOption = (optionId: string) => {
    if (!currentQuestion) return;
    setResponses((prev) => {
      const existing = prev[currentQuestion.id] ?? { selectedOptionIds: [], markedForReview: false };
      let nextIds: string[];
      if (currentQuestion.type === 'multiple_choice') {
        nextIds = existing.selectedOptionIds.includes(optionId)
          ? existing.selectedOptionIds.filter((id) => id !== optionId)
          : [...existing.selectedOptionIds, optionId];
      } else {
        nextIds = [optionId];
      }
      return {
        ...prev,
        [currentQuestion.id]: { ...existing, selectedOptionIds: nextIds },
      };
    });
  };

  const clearSelection = () => {
    if (!currentQuestion) return;
    setResponses((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        selectedOptionIds: [],
        markedForReview: prev[currentQuestion.id]?.markedForReview ?? false,
      },
    }));
  };

  const toggleReview = () => {
    if (!currentQuestion) return;
    setResponses((prev) => {
      const existing = prev[currentQuestion.id] ?? { selectedOptionIds: [], markedForReview: false };
      return {
        ...prev,
        [currentQuestion.id]: { ...existing, markedForReview: !existing.markedForReview },
      };
    });
  };

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of activeQuestions) {
      const r = responses[q.id];
      if (r?.selectedOptionIds.length) answered += 1;
      if (r?.markedForReview) marked += 1;
    }
    return { answered, marked, unanswered: activeQuestions.length - answered };
  }, [activeQuestions, responses]);

  const retryIncorrect = () => {
    if (!resultAttempt) return;
    const wrongIds = new Set(
      resultAttempt.answers.filter((a) => !a.isCorrect).map((a) => a.questionId)
    );
    const subset = questions.filter((q) => wrongIds.has(q.id));
    if (subset.length === 0) return;
    hasAutoSubmittedRef.current = false;
    setActiveQuestions(subset);
    setResponses({});
    setCurrentIndex(0);
    setSecondsLeft(Math.max(3, subset.length * 2) * 60);
    setStartedAt(new Date().toISOString());
    setResultAttempt(null);
    setPhase('active');
  };

  if (phase === 'result' && resultAttempt) {
    const released = isResultReleased(practiceSet);
    const incorrectCount = resultAttempt.incorrectCount + resultAttempt.unansweredCount;
    const questionMap = new Map(questions.map((q) => [q.id, q]));

    return (
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-5 md:flex-row md:items-center">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge tone="green">Attempt recorded</Badge>
                {resultAttempt.autoSubmitted && <Badge tone="amber">Auto-submitted on timeout</Badge>}
                <Badge tone="blue">
                  <ShieldCheck className="h-3 w-3" /> Authoritative scoring
                </Badge>
              </div>
              <h2 className="text-xl font-bold text-[#172554]">{practiceSet.title}</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Completed in {formatDurationTimer(resultAttempt.durationSeconds)} · Scored via server-authoritative adapter (answer keys never trusted from browser).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {incorrectCount > 0 && released && (
                <Button variant="secondary" size="sm" onClick={retryIncorrect}>
                  <RotateCcw className="h-4 w-4" />
                  Retry incorrect ({incorrectCount})
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={onExit}>
                Back to practice hub
              </Button>
            </div>
          </div>

          {!released ? (
            <div className="mt-6 rounded-xl border border-[#FEF3C7] bg-[#FFFBEB] p-5 text-sm text-[#92400E]">
              <p className="font-bold">Delayed result release active</p>
              <p className="mt-1 text-xs">
                Your responses have been safely recorded. Answer keys and explanations remain hidden until the scheduled release time.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-medium text-[#64748B]">Final score</p>
                <p className="mt-1 text-2xl font-bold text-[#172554] tabular-nums">
                  {resultAttempt.score} <span className="text-sm font-medium text-[#64748B]">/ {resultAttempt.maxScore}</span>
                </p>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-medium text-[#64748B]">Accuracy</p>
                <p className="mt-1 text-2xl font-bold text-[#3156D9] tabular-nums">
                  {resultAttempt.accuracyPercent}%
                </p>
              </div>
              <div className="rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] p-4">
                <p className="text-xs font-medium text-[#166534]">Correct</p>
                <p className="mt-1 text-2xl font-bold text-[#16A34A] tabular-nums">
                  {resultAttempt.correctCount}
                </p>
              </div>
              <div className="rounded-lg border border-[#FEE2E2] bg-[#FEF2F2] p-4">
                <p className="text-xs font-medium text-[#991B1B]">Incorrect / Skipped</p>
                <p className="mt-1 text-2xl font-bold text-[#DC2626] tabular-nums">
                  {resultAttempt.incorrectCount} / {resultAttempt.unansweredCount}
                </p>
              </div>
            </div>
          )}
        </Card>

        {released && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#172554]">Detailed answer review & explanations</h3>
            {resultAttempt.answers.map((ans, idx) => {
              const q = questionMap.get(ans.questionId);
              if (!q) return null;
              return (
                <Card key={ans.questionId} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#172554] text-xs font-bold text-white tabular-nums">
                        {idx + 1}
                      </span>
                      {ans.selectedOptionIds.length === 0 ? (
                        <Badge tone="neutral">Skipped</Badge>
                      ) : ans.isCorrect ? (
                        <Badge tone="green">
                          <CheckCircle2 className="h-3 w-3" /> Correct (+{ans.marksAwarded})
                        </Badge>
                      ) : (
                        <Badge tone="red">
                          <XCircle className="h-3 w-3" /> Incorrect ({ans.marksAwarded})
                        </Badge>
                      )}
                      {q.isPyq && q.pyqExamName && (
                        <Badge tone="violet">
                          {q.pyqExamName} {q.pyqYear}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-[#64748B]">{q.topicTag}</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold leading-relaxed text-[#0F172A]">{q.prompt}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => {
                      const isCorrectOpt = q.correctOptionIds.includes(opt.id);
                      const isSelected = ans.selectedOptionIds.includes(opt.id);
                      return (
                        <div
                          key={opt.id}
                          className={cn(
                            'rounded-lg border px-3 py-2 text-xs',
                            isCorrectOpt && 'border-[#16A34A] bg-[#DCFCE7]/50 font-semibold text-[#166534]',
                            !isCorrectOpt && isSelected && 'border-[#DC2626] bg-[#FEE2E2]/60 text-[#991B1B]',
                            !isCorrectOpt && !isSelected && 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                          )}
                        >
                          <span className="mr-1.5 font-bold uppercase">{opt.id}.</span>
                          {opt.text}
                          {isCorrectOpt && <span className="ml-2 text-[10px] font-bold">(Answer)</span>}
                          {!isCorrectOpt && isSelected && <span className="ml-2 text-[10px] font-bold">(Your choice)</span>}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#334155]">
                    <span className="font-bold text-[#172554]">Explanation: </span>
                    {q.explanation}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-semibold text-[#172554]">No questions are attached to this practice set yet.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={onExit}>
          Go back
        </Button>
      </Card>
    );
  }

  const timerLow = secondsLeft <= 60;

  return (
    <div className="space-y-4">
      {/* Top sticky bar */}
      <Card className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[#172554]">{practiceSet.title}</p>
          <p className="text-xs text-[#64748B]">
            Question {currentIndex + 1} of {activeQuestions.length} ·{' '}
            {practiceSet.negativeMarkingEnabled ? 'Negative marking ON' : 'No negative marking'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold tabular-nums',
              timerLow
                ? 'border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#172554]'
            )}
          >
            <Clock className="h-4 w-4" />
            {formatDurationTimer(secondsLeft)}
          </div>
          <Button size="sm" variant="primary" onClick={() => setConfirmOpen(true)}>
            Submit test
          </Button>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        {/* Question Card */}
        <Card className="flex flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">Q{currentIndex + 1}</Badge>
              <Badge tone={currentQuestion.type === 'multiple_choice' ? 'violet' : 'blue'}>
                {currentQuestion.type === 'multiple_choice' ? 'Multiple select' : 'Single choice'}
              </Badge>
              <Badge tone="neutral">{currentQuestion.difficulty}</Badge>
              {currentQuestion.isPyq && currentQuestion.pyqExamName && (
                <Badge tone="amber">
                  Sample PYQ · {currentQuestion.pyqExamName} {currentQuestion.pyqYear}
                </Badge>
              )}
            </div>
            <span className="text-xs font-semibold text-[#475569] tabular-nums">
              +{currentQuestion.marks} / -{practiceSet.negativeMarkingEnabled ? currentQuestion.negativeMarks : 0} marks
            </span>
          </div>

          <p className="mt-5 text-base font-semibold leading-relaxed text-[#0F172A]">
            {currentQuestion.prompt}
          </p>

          <div className="mt-5 space-y-2.5">
            {currentQuestion.options.map((opt) => {
              const selected = currentResponse?.selectedOptionIds.includes(opt.id) ?? false;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleOption(opt.id)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors',
                    selected
                      ? 'border-[#3156D9] bg-[#EEF2FF] text-[#172554]'
                      : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#94A3B8] hover:bg-[#F8FAFC]'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-bold uppercase',
                      selected
                        ? 'border-[#3156D9] bg-[#3156D9] text-white'
                        : 'border-[#CBD5E1] bg-white text-[#475569]'
                    )}
                  >
                    {opt.id}
                  </span>
                  <span className="leading-relaxed">{opt.text}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
            <div className="flex flex-wrap gap-2">
              <Button variant={currentResponse?.markedForReview ? 'secondary' : 'outline'} size="sm" onClick={toggleReview}>
                <Flag className="h-3.5 w-3.5" />
                {currentResponse?.markedForReview ? 'Marked for review' : 'Mark for review'}
              </Button>
              <Button variant="ghost" size="sm" onClick={clearSelection}>
                Clear choice
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              {currentIndex < activeQuestions.length - 1 ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setCurrentIndex((i) => Math.min(activeQuestions.length - 1, i + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button variant="navy" size="sm" onClick={() => setConfirmOpen(true)}>
                  Finish & submit
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Question Palette */}
        <Card className="h-fit p-4">
          <p className="text-sm font-bold text-[#172554]">Question palette</p>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {activeQuestions.map((q, idx) => {
              const r = responses[q.id];
              const isAnswered = Boolean(r?.selectedOptionIds.length);
              const isMarked = Boolean(r?.markedForReview);
              const isActive = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Jump to question ${idx + 1}`}
                  className={cn(
                    'flex h-9 w-full items-center justify-center rounded-lg border text-xs font-bold tabular-nums',
                    isActive && 'ring-2 ring-[#3156D9] ring-offset-1',
                    isMarked
                      ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                      : isAnswered
                        ? 'border-[#16A34A] bg-[#DCFCE7] text-[#166534]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                  )}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#475569]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#DCFCE7] border border-[#16A34A]" /> Answered
              </span>
              <span className="font-bold tabular-nums">{stats.answered}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#FEF3C7] border border-[#F59E0B]" /> Review
              </span>
              <span className="font-bold tabular-nums">{stats.marked}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#F8FAFC] border border-[#E2E8F0]" /> Unanswered
              </span>
              <span className="font-bold tabular-nums">{stats.unanswered}</span>
            </div>
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#EEF2FF] p-2.5 text-[11px] text-[#3156D9]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>Progress auto-submits when the timer reaches 00:00.</span>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => finalizeSubmit(false)}
        title="Submit this practice attempt?"
        description={`You have answered ${stats.answered} of ${activeQuestions.length} questions (${stats.unanswered} unanswered, ${stats.marked} marked for review). Final scores will be calculated from the authoritative answer key.`}
        confirmLabel="Submit attempt"
        danger={false}
      />
    </div>
  );
};
