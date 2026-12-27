import { describe, expect, it } from 'vitest';
import { validateExamPackage, type DomainPackage } from '../validatePackage';

function validPackage(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    generatedAt: '2026-01-01T12:00:00.000Z',
    source: {
      portalUrl: 'https://www.marinha.mil.br/sspm/provasegabaritos/provag_princ',
      retrievedAt: '2026-01-01T12:00:00.000Z',
    },
    exams: [
      {
        id: 'EX_2024_SUP',
        year: 2024,
        level: 'SUPERIOR',
        title: '<titulo sintetico>',
        edition: 'T1',
        sourceUrl: 'https://www.marinha.mil.br/sspm/provasegabaritos/provag_princ',
        verified: true,
      },
    ],
    passages: [],
    questions: [
      {
        id: 'Q1',
        examId: 'EX_2024_SUP',
        questionNumber: 1,
        year: 2024,
        level: 'SUPERIOR',
        topic: 'CRASE',
        subtopic: 'Uso',
        pattern: 'CRASE',
        origin: 'OFFICIAL',
        statement: '<enunciado sintetico de teste>',
        options: [
          { key: 'A', text: 'a' },
          { key: 'B', text: 'b' },
          { key: 'C', text: 'c' },
          { key: 'D', text: 'd' },
          { key: 'E', text: 'e' },
        ],
        correctOption: 'C',
        explanation: '<justificativa sintetica de teste>',
      },
    ],
    answerKeys: [{ examId: 'EX_2024_SUP', answers: [{ number: 1, option: 'C' }] }],
  };
}

function clone(pkg: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(pkg)) as Record<string, unknown>;
}

describe('ExamPackageSchema', () => {
  it('aceita pacote válido e normaliza origem oficial como aprovada', () => {
    const result = validateExamPackage(validPackage());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect((result.data as DomainPackage).stats.officialCount).toBe(1);
      expect((result.data as DomainPackage).questions[0]?.approved).toBe(true);
    }
  });

  it('rejeita ano fora do recorte 2024–2026', () => {
    const pkg = clone(validPackage());
    (pkg.exams as Record<string, unknown>[])[0]!.year = 2023;
    expect(validateExamPackage(pkg).ok).toBe(false);
  });

  it('rejeita prova não verificada', () => {
    const pkg = clone(validPackage());
    (pkg.exams as Record<string, unknown>[])[0]!.verified = false;
    expect(validateExamPackage(pkg).ok).toBe(false);
  });

  it('rejeita alternativas fora da ordem A–E', () => {
    const pkg = clone(validPackage());
    const options = (pkg.questions as Record<string, unknown>[])[0]!.options as Record<string, unknown>[];
    options[0]!.key = 'B';
    expect(validateExamPackage(pkg).ok).toBe(false);
  });

  it('rejeita divergência entre gabarito e questão oficial', () => {
    const pkg = clone(validPackage());
    (pkg.answerKeys as { answers: { option: string }[] }[])[0]!.answers[0]!.option = 'D';
    const result = validateExamPackage(pkg);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => issue.message.includes('Gabarito diverge'))).toBe(true);
    }
  });

  it('rejeita questão oficial sem examId', () => {
    const pkg = clone(validPackage());
    delete (pkg.questions as Record<string, unknown>[])[0]!.examId;
    expect(validateExamPackage(pkg).ok).toBe(false);
  });

  it('rejeita inédita aprovada sem revisão humana', () => {
    const pkg = clone(validPackage());
    const question = (pkg.questions as Record<string, unknown>[])[0]!;
    question.origin = 'AI_GENERATED';
    delete question.examId;
    delete question.questionNumber;
    delete question.year;
    question.approved = true;
    expect(validateExamPackage(pkg).ok).toBe(false);
  });

  it('rejeita JSON inválido', () => {
    const result = validateExamPackage('{invalid');
    expect(result.ok).toBe(false);
  });
});
