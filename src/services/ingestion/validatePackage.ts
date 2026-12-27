import type { Exam, Passage, Question } from '@/shared/types/domain';
import { ExamPackageSchema, type ExamPackage } from './schemas';

export interface PackageIssue {
  path: string;
  message: string;
}

export interface DomainPackage {
  exams: Exam[];
  passages: Passage[];
  questions: Question[];
  stats: {
    examsCount: number;
    passagesCount: number;
    questionsCount: number;
    officialCount: number;
    generatedCount: number;
    years: number[];
    levels: string[];
  };
}

export type ValidationResult =
  | { ok: true; data: DomainPackage }
  | { ok: false; issues: PackageIssue[] };

export function formatIssues(issues: { path: (string | number)[]; message: string }[]): PackageIssue[] {
  return issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join('.') : '<raiz>',
    message: issue.message,
  }));
}

export function toDomainPackage(pkg: ExamPackage): DomainPackage {
  const exams: Exam[] = pkg.exams.map((exam) => ({
    id: exam.id,
    year: exam.year,
    level: exam.level,
    title: exam.title,
    edition: exam.edition,
    sourceUrl: exam.sourceUrl,
    pdfUrl: exam.pdfUrl ?? null,
    verified: true,
    downloadedAt: exam.downloadedAt ?? null,
    createdAt: pkg.generatedAt,
  }));

  const passages: Passage[] = pkg.passages.map((passage) => ({
    id: passage.id,
    examId: passage.examId,
    year: passage.year,
    level: passage.level,
    bodyText: passage.bodyText,
  }));

  const examById = new Map(exams.map((exam) => [exam.id, exam]));
  const questions: Question[] = pkg.questions.map((question) => {
    const exam = question.examId ? examById.get(question.examId) : undefined;
    const approved =
      question.origin === 'OFFICIAL' ? true : (question.approved ?? false);
    return {
      id: question.id,
      examId: question.examId ?? null,
      questionNumber: question.questionNumber ?? null,
      year: exam?.year ?? question.year ?? null,
      level: exam?.level ?? question.level,
      passageId: question.passageId ?? null,
      topic: question.topic,
      subtopic: question.subtopic,
      pattern: question.pattern,
      origin: question.origin,
      statement: question.statement,
      options: question.options,
      correctOption: question.correctOption,
      explanation: question.explanation ?? null,
      styleReferenceId: question.styleReferenceId ?? null,
      approved,
      reviewedBy: question.reviewedBy ?? null,
      reviewedAt: question.reviewedAt ?? null,
      createdAt: pkg.generatedAt,
    };
  });

  return {
    exams,
    passages,
    questions,
    stats: {
      examsCount: exams.length,
      passagesCount: passages.length,
      questionsCount: questions.length,
      officialCount: questions.filter((q) => q.origin === 'OFFICIAL').length,
      generatedCount: questions.filter((q) => q.origin === 'AI_GENERATED').length,
      years: [...new Set(exams.map((e) => e.year))].sort((a, b) => a - b),
      levels: [...new Set(exams.map((e) => e.level))].sort(),
    },
  };
}

export function validateExamPackage(input: unknown): ValidationResult {
  const parsed = ExamPackageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, issues: formatIssues(parsed.error.issues) };
  }
  return { ok: true, data: toDomainPackage(parsed.data) };
}

export function parseAndValidateExamPackage(rawText: string): ValidationResult {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return { ok: false, issues: [{ path: '<JSON>', message: 'Arquivo JSON inválido' }] };
  }
  return validateExamPackage(json);
}
