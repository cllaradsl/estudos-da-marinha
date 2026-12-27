import { describe, expect, it } from 'vitest';
import { assembleMockExam, normalizeIncidence } from '../mockAssembly';
import { makeQuestion } from './fixtures';

function officialPool(count: number, topic = 'CRASE') {
  return Array.from({ length: count }, (_, i) =>
    makeQuestion({ id: `off-${i}`, topic, questionNumber: i + 1 }),
  );
}

function generatedPool(count: number) {
  return Array.from({ length: count }, (_, i) =>
    makeQuestion({
      id: `gen-${i}`,
      origin: 'AI_GENERATED',
      examId: null,
      year: null,
      approved: true,
      reviewedBy: 'revisor',
      reviewedAt: '2026-01-01T00:00:00.000Z',
    }),
  );
}

describe('mockAssembly', () => {
  it('OFICIAL usa apenas questões oficiais e sinaliza caderno incompleto', () => {
    const pool = [...officialPool(5), ...generatedPool(10)];
    const result = assembleMockExam({ questions: pool, mode: 'OFICIAL', count: 40, rng: () => 0.1 });
    expect(result.questions).toHaveLength(5);
    expect(result.composition).toEqual({ official: 5, generated: 0 });
    expect(result.canStart).toBe(false);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('HIBRIDO respeita a proporção e exclui inéditas não aprovadas', () => {
    const unapproved = makeQuestion({
      id: 'gen-unapproved',
      origin: 'AI_GENERATED',
      examId: null,
      approved: false,
    });
    const pool = [...officialPool(40), ...generatedPool(6), unapproved];
    const result = assembleMockExam({
      questions: pool,
      mode: 'HIBRIDO',
      count: 40,
      generatedRatio: 0.3,
      rng: () => 0.2,
    });
    expect(result.questions).toHaveLength(40);
    expect(result.composition.generated).toBe(6);
    expect(result.composition.official).toBe(34);
    expect(result.questions.some((q) => q.id === 'gen-unapproved')).toBe(false);
    expect(result.warnings.length).toBeGreaterThan(0); // faltaram inéditas para 30%
  });

  it('FOCO_EM_FALHAS prioriza o tópico com maior taxa de erro', () => {
    const topics = [
      ...Array.from({ length: 15 }, (_, i) =>
        makeQuestion({ id: `weak-${i}`, topic: 'REGENCIA' }),
      ),
      ...Array.from({ length: 15 }, (_, i) =>
        makeQuestion({ id: `strong-${i}`, topic: 'CRASE' }),
      ),
    ];
    const result = assembleMockExam({
      questions: topics,
      mode: 'FOCO_EM_FALHAS',
      count: 10,
      incidenceByTopic: { REGENCIA: 0.5, CRASE: 0.5 },
      topicStats: [
        { topic: 'REGENCIA', subtopic: 'S', level: 'SUPERIOR', attempts: 10, correct: 1, accuracy: 10 },
        { topic: 'CRASE', subtopic: 'S', level: 'SUPERIOR', attempts: 10, correct: 10, accuracy: 100 },
      ],
      rng: () => 0.1,
    });
    const weakCount = result.questions.filter((q) => q.topic === 'REGENCIA').length;
    expect(weakCount).toBeGreaterThan(5);
  });

  it('normaliza incidência apenas sobre questões oficiais', () => {
    const incidence = normalizeIncidence([
      makeQuestion({ id: 'a', topic: 'CRASE' }),
      makeQuestion({ id: 'b', topic: 'CRASE' }),
      makeQuestion({ id: 'c', topic: 'REGENCIA' }),
      makeQuestion({ id: 'd', topic: 'PONTUACAO', origin: 'AI_GENERATED', examId: null }),
    ]);
    expect(incidence).toEqual({ CRASE: 1, REGENCIA: 0.5 });
  });
});
