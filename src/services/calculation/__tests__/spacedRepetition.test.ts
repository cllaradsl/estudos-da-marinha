import { describe, expect, it } from 'vitest';
import { buildMistakeReviewIds, computeNextReview, isDue } from '../spacedRepetition';
import type { MockAnswer, QuestionReview } from '@/shared/types/domain';

const now = new Date('2026-01-10T12:00:00.000Z');

const current: QuestionReview = {
  questionId: 'q1',
  nextReviewAt: now.toISOString(),
  intervalDays: 1,
  easeFactor: 2.5,
  lastResult: null,
  updatedAt: now.toISOString(),
};

describe('spacedRepetition', () => {
  it('aumenta o intervalo após acerto e agenda revisão imediata após erro', () => {
    const correct = computeNextReview(true, current, now);
    expect(correct.intervalDays).toBeGreaterThan(1);
    expect(correct.lastResult).toBe('CORRECT');
    expect(isDue(correct, now)).toBe(false);

    const wrong = computeNextReview(false, current, now);
    expect(wrong.intervalDays).toBe(0);
    expect(wrong.lastResult).toBe('WRONG');
    expect(isDue(wrong, now)).toBe(true);
  });

  it('monta lista de revisão sem duplicatas: erradas, em branco, vencidas', () => {
    const answers: MockAnswer[] = [
      { sessionId: 's1', questionId: 'q2', selectedOption: 'B', isCorrect: false, answeredAt: now.toISOString() },
      { sessionId: 's1', questionId: 'q3', selectedOption: 'A', isCorrect: true, answeredAt: now.toISOString() },
    ];
    const ids = buildMistakeReviewIds({
      answers,
      sessionQuestionIds: ['q2', 'q3', 'q4'],
      dueReviewIds: ['q4', 'q5'],
    });
    expect(ids).toEqual(['q2', 'q4', 'q5']);
  });
});
