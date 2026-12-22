import type { AttemptAnswer, PracticeSet, Question, TestAttempt } from '../types/lms';
import { generateId } from './utils';

export interface SubmittedResponseMap {
  [questionId: string]: {
    selectedOptionIds: string[];
    markedForReview: boolean;
  };
}

/**
 * Authoritative scoring engine.
 * In production, this exact logic runs inside a Supabase Edge Function / RPC so the
 * browser never submits a score or sees answer keys before submission/release time.
 */
export function evaluatePracticeAttempt(params: {
  practiceSet: PracticeSet;
  questions: Question[];
  studentId: string;
  responses: SubmittedResponseMap;
  startedAt: string;
  submittedAt?: string;
  durationSeconds: number;
  autoSubmitted?: boolean;
}): TestAttempt {
  const { practiceSet, questions, studentId, responses, startedAt, durationSeconds } = params;
  const submittedAt = params.submittedAt ?? new Date().toISOString();

  const questionMap = new Map<string, Question>(questions.map((q) => [q.id, q]));
  const answers: AttemptAnswer[] = [];

  let attemptedCount = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let score = 0;
  let maxScore = 0;

  for (const questionId of practiceSet.questionIds) {
    const question = questionMap.get(questionId);
    if (!question) continue;

    maxScore += question.marks;
    const response = responses[questionId];
    const selected = Array.from(new Set(response?.selectedOptionIds ?? [])).sort();
    const markedForReview = Boolean(response?.markedForReview);

    if (selected.length === 0) {
      unansweredCount += 1;
      answers.push({
        questionId,
        selectedOptionIds: [],
        markedForReview,
        isCorrect: false,
        marksAwarded: 0,
      });
      continue;
    }

    attemptedCount += 1;
    const expected = Array.from(new Set(question.correctOptionIds)).sort();
    const isCorrect =
      selected.length === expected.length && selected.every((id, idx) => id === expected[idx]);

    if (isCorrect) {
      correctCount += 1;
      score += question.marks;
      answers.push({
        questionId,
        selectedOptionIds: selected,
        markedForReview,
        isCorrect: true,
        marksAwarded: question.marks,
      });
    } else {
      incorrectCount += 1;
      const penalty = practiceSet.negativeMarkingEnabled ? question.negativeMarks : 0;
      score -= penalty;
      answers.push({
        questionId,
        selectedOptionIds: selected,
        markedForReview,
        isCorrect: false,
        marksAwarded: penalty > 0 ? -penalty : 0,
      });
    }
  }

  const roundedScore = Number(score.toFixed(2));
  const roundedMax = Number(maxScore.toFixed(2));
  const accuracyPercent = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

  return {
    id: generateId('att'),
    practiceSetId: practiceSet.id,
    studentId,
    batchId: practiceSet.batchId,
    startedAt,
    submittedAt,
    durationSeconds: Math.max(1, Math.round(durationSeconds)),
    totalQuestions: answers.length,
    attemptedCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    score: roundedScore,
    maxScore: roundedMax,
    accuracyPercent,
    answers,
    autoSubmitted: Boolean(params.autoSubmitted),
    scoringSource: 'server_authoritative_demo_adapter',
  };
}

export function isResultReleased(practiceSet: PracticeSet, now = new Date()): boolean {
  if (!practiceSet.resultReleaseAt) return true;
  const releaseTime = new Date(practiceSet.resultReleaseAt).getTime();
  if (Number.isNaN(releaseTime)) return true;
  return now.getTime() >= releaseTime;
}
