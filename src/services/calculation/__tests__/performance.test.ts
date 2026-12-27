import { describe, expect, it } from 'vitest';
import { buildEvolution, buildSubjectPerformance, calculateSessionSummary, classifyPerformance } from '../performance';
import type { MockAnswer, MockSession } from '@/shared/types/domain';
import { makeQuestion } from './fixtures';

const session: MockSession = {
  id: 's1',
  mode: 'OFICIAL',
  level: 'SUPERIOR',
  totalQuestions: 4,
  timerLimitSec: 7200,
  questionIds: ['q1', 'q2', 'q3', 'q4'],
  startedAt: '2026-01-01T10:00:00.000Z',
  finishedAt: '2026-01-01T11:00:00.000Z',
  durationSec: 3600,
  status: 'SUBMITTED',
};

function answer(questionId: string, isCorrect: boolean): MockAnswer {
  return {
    sessionId: 's1',
    questionId,
    selectedOption: isCorrect ? 'A' : 'B',
    isCorrect,
    answeredAt: '2026-01-01T10:30:00.000Z',
    timeSpentSec: 120,
  };
}

describe('performance', () => {
  it('calcula nota, percentual, tempo médio e separação por origem', () => {
    const contexts = [
      { answer: answer('q1', true), question: makeQuestion({ id: 'q1', topic: 'CRASE' }) },
      { answer: answer('q2', false), question: makeQuestion({ id: 'q2', topic: 'CRASE' }) },
      {
        answer: answer('q3', true),
        question: makeQuestion({ id: 'q3', topic: 'REGENCIA', origin: 'AI_GENERATED', examId: null }),
      },
    ];
    const summary = calculateSessionSummary(session, contexts);
    expect(summary.score).toBe(2);
    expect(summary.scorePct).toBe(50);
    expect(summary.answered).toBe(3);
    expect(summary.unanswered).toBe(1);
    expect(summary.avgSecondsPerQuestion).toBe(120);
    expect(summary.official.accuracy).toBe(50);
    expect(summary.generated.accuracy).toBe(100);
  });

  it('classifica pontos fortes e críticos pelos limiares', () => {
    const contexts = [
      { answer: answer('q1', true), question: makeQuestion({ id: 'q1', topic: 'CRASE' }) },
      { answer: answer('q2', true), question: makeQuestion({ id: 'q2', topic: 'CRASE' }) },
      { answer: answer('q3', true), question: makeQuestion({ id: 'q3', topic: 'CRASE' }) },
      { answer: answer('q4', false), question: makeQuestion({ id: 'q4', topic: 'REGENCIA' }) },
    ];
    const subjects = buildSubjectPerformance(contexts);
    expect(subjects[0]).toMatchObject({ topic: 'REGENCIA', accuracy: 0, classification: 'CRITICAL' });
    expect(subjects[1]).toMatchObject({ topic: 'CRASE', accuracy: 100, classification: 'STRONG' });
    expect(classifyPerformance(65)).toBe('STABLE');
  });

  it('gera série de evolução apenas de sessões enviadas', () => {
    const points = buildEvolution([
      session,
      { ...session, id: 's2', status: 'IN_PROGRESS', scorePct: null },
    ]);
    expect(points).toHaveLength(1);
    expect(points[0]?.percent).toBe(0);
  });
});
