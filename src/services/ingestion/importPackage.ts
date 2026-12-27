import { makeId, nowISO } from '@/services/db/helpers';
import { insertExam } from '@/services/db/repositories/exams';
import { findImportBatchByChecksum, insertImportBatch } from '@/services/db/repositories/importBatches';
import { insertPassage } from '@/services/db/repositories/passages';
import { insertQuestion } from '@/services/db/repositories/questions';
import { runInTransaction } from '@/services/db/transaction';
import {
  parseAndValidateExamPackage,
  type DomainPackage,
  type PackageIssue,
} from './validatePackage';

/** Hash determinístico de idempotência (não criptográfico) sobre o texto do pacote. */
export function computeChecksum(text: string): string {
  const hash = (seed: number) => {
    let h = seed >>> 0;
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  };
  return `${hash(2166136261)}${hash(0x9e3779b9)}`;
}

export type ImportResult =
  | {
      status: 'IMPORTED' | 'ALREADY_IMPORTED';
      checksum: string;
      examsCount: number;
      questionsCount: number;
      message: string;
    }
  | {
      status: 'INVALID';
      issues: PackageIssue[];
      message: string;
    };

export async function importExamPackage(
  rawText: string,
  options: { filename?: string } = {},
): Promise<ImportResult> {
  const validation = parseAndValidateExamPackage(rawText);
  if (!validation.ok) {
    return {
      status: 'INVALID',
      issues: validation.issues,
      message: `Pacote rejeitado: ${validation.issues.length} erro(s) de validação.`,
    };
  }

  const checksum = computeChecksum(rawText);
  const existing = await findImportBatchByChecksum(checksum);
  if (existing && existing.status === 'IMPORTED') {
    return {
      status: 'ALREADY_IMPORTED',
      checksum,
      examsCount: existing.examsCount,
      questionsCount: existing.questionsCount,
      message: 'Este pacote já foi importado anteriormente.',
    };
  }

  const data = validation.data;
  await runInTransaction(async (db) => {
    for (const exam of data.exams) {
      await insertExam(exam, db);
    }
    for (const passage of data.passages) {
      await insertPassage(passage, db);
    }
    for (const question of data.questions) {
      let styleReferenceId = question.styleReferenceId;
      if (styleReferenceId) {
        const row = await db.getFirstAsync<{ id: string }>(
          'SELECT id FROM questions WHERE id = ? AND origin = ?;',
          [styleReferenceId, 'OFFICIAL'],
        );
        const inPackage = data.questions.some(
          (q) => q.id === styleReferenceId && q.origin === 'OFFICIAL',
        );
        if (!row && !inPackage) {
          styleReferenceId = null;
        }
      }
      await insertQuestion({ ...question, styleReferenceId }, db);
    }
    await insertImportBatch(
      {
        id: makeId('batch'),
        filename: options.filename ?? 'pacote.json',
        checksum,
        importedAt: nowISO(),
        examsCount: data.stats.examsCount,
        questionsCount: data.stats.questionsCount,
        status: 'IMPORTED',
      },
      db,
    );
  });

  return {
    status: 'IMPORTED',
    checksum,
    examsCount: data.stats.examsCount,
    questionsCount: data.stats.questionsCount,
    message: `${data.stats.examsCount} prova(s) e ${data.stats.questionsCount} questão(ões) importadas.`,
  };
}

export async function dryRunExamPackage(
  rawText: string,
): Promise<{ ok: true; data: DomainPackage } | { ok: false; issues: PackageIssue[] }> {
  return parseAndValidateExamPackage(rawText);
}
