import type { Exam, Question } from '@/shared/types/domain';

/** Dados exclusivamente sintéticos para testes; nunca usados como seed do app. */
export function makeQuestion(overrides: Partial<Question> = {}): Question {
  return {
    id: 'test-q',
    examId: 'test-exam',
    questionNumber: 1,
    year: 2024,
    level: 'SUPERIOR',
    passageId: null,
    topic: 'CRASE',
    subtopic: 'Uso da crase',
    pattern: 'CRASE',
    origin: 'OFFICIAL',
    statement: '<enunciado sintético de teste>',
    options: [
      { key: 'A', text: 'A' },
      { key: 'B', text: 'B' },
      { key: 'C', text: 'C' },
      { key: 'D', text: 'D' },
      { key: 'E', text: 'E' },
    ],
    correctOption: 'A',
    explanation: '<comentário sintético de teste>',
    styleReferenceId: null,
    approved: true,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeExam(overrides: Partial<Exam> = {}): Exam {
  return {
    id: 'test-exam',
    year: 2024,
    level: 'SUPERIOR',
    title: '<prova sintética de teste>',
    edition: 'T1',
    sourceUrl: 'https://www.marinha.mil.br/sspm/provasegabaritos/provag_princ',
    pdfUrl: null,
    verified: true,
    checksum: null,
    downloadedAt: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}
