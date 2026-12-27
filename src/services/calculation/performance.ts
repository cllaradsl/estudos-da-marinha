import type {
  MockAnswer,
  MockSession,
  PerformanceClass,
  PerformanceThresholds,
  Question,
} from '@/shared/types/domain';
import { DEFAULT_THRESHOLDS } from '@/shared/constants';
import { percent } from '@/shared/utils/percent';
import { formatDate } from '@/shared/utils/formatTime';

export interface AnswerContext {
  answer: MockAnswer;
  question: Question;
}

export interface OriginPerformance {
  attempts: number;
  correct: number;
  accuracy: number | null;
}

export interface SessionSummary {
  sessionId: string;
  totalQuestions: number;
  answered: number;
  unanswered: number;
  correct: number;
  wrong: number;
  score: number;
  scorePct: number | null;
  durationSec: number;
  avgSecondsPerQuestion: number | null;
  official: OriginPerformance;
  generated: OriginPerformance;
}

export interface SubjectPerformance {
  topic: string;
  attempts: number;
  correct: number;
  accuracy: number;
  classification: PerformanceClass;
}

export interface EvolutionPoint {
  label: string;
  percent: number;
  sessionId: string;
}

export function classifyPerformance(
  accuracy: number,
  thresholds: PerformanceThresholds = DEFAULT_THRESHOLDS,
): PerformanceClass {
  if (accuracy >= thresholds.strongMin) return 'STRONG';
  if (accuracy < thresholds.criticalMax) return 'CRITICAL';
  return 'STABLE';
}

function summarizeOrigin(contexts: AnswerContext[], origin: 'OFFICIAL' | 'AI_GENERATED'): OriginPerformance {
  const subset = contexts.filter((ctx) => ctx.question.origin === origin);
  const correct = subset.filter((ctx) => ctx.answer.isCorrect).length;
  return {
    attempts: subset.length,
    correct,
    accuracy: percent(correct, subset.length),
  };
}

export function calculateSessionSummary(
  session: MockSession,
  contexts: AnswerContext[],
): SessionSummary {
  const correct = contexts.filter((ctx) => ctx.answer.isCorrect).length;
  const totalTime = contexts.reduce((sum, ctx) => sum + (ctx.answer.timeSpentSec ?? 0), 0);
  const durationSec =
    session.durationSec ??
    Math.max(0, Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000));

  return {
    sessionId: session.id,
    totalQuestions: session.totalQuestions,
    answered: contexts.length,
    unanswered: Math.max(0, session.totalQuestions - contexts.length),
    correct,
    wrong: contexts.length - correct,
    score: correct,
    scorePct: percent(correct, session.totalQuestions),
    durationSec,
    avgSecondsPerQuestion: contexts.length > 0 ? Math.round(totalTime / contexts.length) : null,
    official: summarizeOrigin(contexts, 'OFFICIAL'),
    generated: summarizeOrigin(contexts, 'AI_GENERATED'),
  };
}

export function buildSubjectPerformance(
  contexts: AnswerContext[],
  thresholds: PerformanceThresholds = DEFAULT_THRESHOLDS,
): SubjectPerformance[] {
  const grouped = new Map<string, { attempts: number; correct: number }>();
  for (const ctx of contexts) {
    const current = grouped.get(ctx.question.topic) ?? { attempts: 0, correct: 0 };
    current.attempts += 1;
    if (ctx.answer.isCorrect) current.correct += 1;
    grouped.set(ctx.question.topic, current);
  }
  return [...grouped.entries()]
    .map(([topic, stat]) => {
      const accuracy = percent(stat.correct, stat.attempts) ?? 0;
      return {
        topic,
        attempts: stat.attempts,
        correct: stat.correct,
        accuracy,
        classification: classifyPerformance(accuracy, thresholds),
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts);
}

export function buildEvolution(sessions: MockSession[]): EvolutionPoint[] {
  return [...sessions]
    .filter((session) => session.status === 'SUBMITTED' && session.scorePct !== null)
    .sort((a, b) => (a.finishedAt ?? a.startedAt).localeCompare(b.finishedAt ?? b.startedAt))
    .map((session) => ({
      label: formatDate(session.finishedAt ?? session.startedAt),
      percent: session.scorePct ?? 0,
      sessionId: session.id,
    }));
}
