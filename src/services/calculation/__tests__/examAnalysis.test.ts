import { describe, expect, it } from 'vitest';
import { buildAnalysisReport, getDatasetStatus } from '../examAnalysis';
import { makeExam, makeQuestion } from './fixtures';

describe('examAnalysis', () => {
  it('bloqueia percentuais quando o dataset está vazio', () => {
    const status = getDatasetStatus([], [], []);
    expect(status.empty).toBe(true);
    const report = buildAnalysisReport({
      status,
      filters: { level: 'AMBOS', years: [2024, 2025, 2026] },
      totalOfficialQuestions: 0,
      topicCounts: [],
      subtopicCounts: [],
      patternCounts: [],
    });
    expect(report.percentagesAvailable).toBe(false);
    expect(report.topicRanking).toEqual([]);
  });

  it('calcula contagem e percentual sobre questões oficiais ingeridas', () => {
    const exam = makeExam();
    const questions = [
      makeQuestion({ id: 'q1', topic: 'CRASE' }),
      makeQuestion({ id: 'q2', topic: 'CRASE' }),
      makeQuestion({ id: 'q3', topic: 'REGENCIA' }),
      makeQuestion({ id: 'q4', origin: 'AI_GENERATED', examId: null, topic: 'CRASE' }),
    ];
    const status = getDatasetStatus([exam], questions, []);
    expect(status.empty).toBe(false);
    expect(status.officialQuestionsCount).toBe(3);
    expect(status.generatedQuestionsCount).toBe(1);

    const report = buildAnalysisReport({
      status,
      filters: { level: 'SUPERIOR', years: [2024] },
      totalOfficialQuestions: 3,
      topicCounts: [
        { key: 'CRASE', count: 2 },
        { key: 'REGENCIA', count: 1 },
      ],
      subtopicCounts: [],
      patternCounts: [{ key: 'CRASE', count: 2 }],
    });
    expect(report.percentagesAvailable).toBe(true);
    expect(report.topicRanking[0]).toEqual({ key: 'CRASE', count: 2, percent: 66.7 });
    expect(report.topicRanking[1]?.percent).toBe(33.3);
    expect(report.patternRanking[0]?.percent).toBe(66.7);
  });
});
