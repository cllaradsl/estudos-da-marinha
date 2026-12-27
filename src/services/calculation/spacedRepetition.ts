import type { MockAnswer, QuestionReview } from '@/shared/types/domain';
import { clamp } from '@/shared/utils/percent';

const DAY_MS = 86_400_000;

export function computeNextReview(
  correct: boolean,
  current: QuestionReview,
  now: Date = new Date(),
): QuestionReview {
  const easeFactor = Math.round(clamp(current.easeFactor + (correct ? 0.1 : -0.2), 1.3, 3) * 100) / 100;
  const intervalDays = correct
    ? Math.max(1, current.intervalDays <= 0 ? 1 : Math.round(current.intervalDays * easeFactor))
    : 0;
  const nextReviewAt = new Date(now.getTime() + intervalDays * DAY_MS).toISOString();
  return {
    questionId: current.questionId,
    nextReviewAt,
    intervalDays,
    easeFactor,
    lastResult: correct ? 'CORRECT' : 'WRONG',
    updatedAt: now.toISOString(),
  };
}

export function isDue(review: QuestionReview, now: Date = new Date()): boolean {
  return new Date(review.nextReviewAt).getTime() <= now.getTime();
}

/** Itens errados/não respondidos da última sessão + revisões vencidas, sem duplicatas. */
export function buildMistakeReviewIds(params: {
  answers: MockAnswer[];
  sessionQuestionIds: string[];
  dueReviewIds: string[];
  limit?: number;
}): string[] {
  const answeredIds = new Set(params.answers.map((answer) => answer.questionId));
  const wrongIds = params.answers.filter((answer) => !answer.isCorrect).map((a) => a.questionId);
  const unansweredIds = params.sessionQuestionIds.filter((id) => !answeredIds.has(id));
  const ordered = [...wrongIds, ...unansweredIds, ...params.dueReviewIds];
  return [...new Set(ordered)].slice(0, params.limit ?? 40);
}
