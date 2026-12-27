import { z } from 'zod';
import { OPTION_KEYS } from '@/shared/constants';

export const OptionKeySchema = z.enum(['A', 'B', 'C', 'D', 'E']);
export const LevelSchema = z.enum(['SUPERIOR', 'TECNICO']);
export const YearSchema = z.union([z.literal(2024), z.literal(2025), z.literal(2026)]);
export const OriginSchema = z.enum(['OFFICIAL', 'AI_GENERATED']);

export const OptionSchema = z
  .object({
    key: OptionKeySchema,
    text: z.string().trim().min(1, 'Texto da alternativa é obrigatório'),
  })
  .strict();

export const ExamSchema = z
  .object({
    id: z.string().trim().min(1),
    year: YearSchema,
    level: LevelSchema,
    title: z.string().trim().min(1),
    edition: z.string().trim().min(1),
    sourceUrl: z.string().url(),
    pdfUrl: z.string().url().nullable().optional(),
    verified: z.literal(true, {
      errorMap: () => ({ message: 'Somente provas oficiais verificadas podem ser ingeridas' }),
    }),
    downloadedAt: z.string().datetime().nullable().optional(),
  })
  .strict();

export const PassageSchema = z
  .object({
    id: z.string().trim().min(1),
    examId: z.string().trim().min(1),
    year: YearSchema,
    level: LevelSchema,
    bodyText: z.string().trim().min(20, 'Texto base muito curto'),
  })
  .strict();

export const QuestionSchema = z
  .object({
    id: z.string().trim().min(1),
    examId: z.string().trim().min(1).nullable().optional(),
    questionNumber: z.number().int().positive().nullable().optional(),
    year: YearSchema.nullable().optional(),
    level: LevelSchema,
    passageId: z.string().trim().min(1).nullable().optional(),
    topic: z.string().trim().min(1),
    subtopic: z.string().trim().min(1),
    pattern: z.string().trim().min(1),
    origin: OriginSchema,
    statement: z.string().trim().min(10, 'Enunciado muito curto'),
    options: z.array(OptionSchema).length(5, 'São exigidas exatamente 5 alternativas (A–E)'),
    correctOption: OptionKeySchema,
    explanation: z.string().trim().min(1).nullable().optional(),
    styleReferenceId: z.string().trim().min(1).nullable().optional(),
    approved: z.boolean().optional(),
    reviewedBy: z.string().trim().min(1).nullable().optional(),
    reviewedAt: z.string().datetime().nullable().optional(),
  })
  .strict()
  .superRefine((question, ctx) => {
    question.options.forEach((option, index) => {
      if (option.key !== OPTION_KEYS[index]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options', index, 'key'],
          message: `Esperado ${OPTION_KEYS[index]} na posição ${index + 1}`,
        });
      }
    });
    if (!question.options.some((option) => option.key === question.correctOption)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctOption'],
        message: 'Gabarito não corresponde a nenhuma alternativa',
      });
    }
    if (question.origin === 'AI_GENERATED') {
      if (!question.explanation || question.explanation.length < 20) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['explanation'],
          message: 'Questão inédita exige justificativa gramatical/textual (mín. 20 caracteres)',
        });
      }
      if (question.approved && (!question.reviewedBy || !question.reviewedAt)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['approved'],
          message: 'Inédita aprovada exige reviewedBy e reviewedAt (revisão humana)',
        });
      }
    }
  });

export const AnswerKeyEntrySchema = z
  .object({
    number: z.number().int().positive(),
    option: OptionKeySchema,
  })
  .strict();

export const AnswerKeySchema = z
  .object({
    examId: z.string().trim().min(1),
    answers: z.array(AnswerKeyEntrySchema).min(1),
  })
  .strict();

export const ExamPackageSchema = z
  .object({
    schemaVersion: z.literal(1),
    generatedAt: z.string().datetime(),
    source: z
      .object({
        portalUrl: z.string().url(),
        retrievedAt: z.string().datetime(),
        notes: z.string().optional(),
      })
      .strict(),
    exams: z.array(ExamSchema).min(1, 'Informe ao menos uma prova oficial'),
    passages: z.array(PassageSchema).default([]),
    questions: z.array(QuestionSchema).min(1, 'Informe ao menos uma questão'),
    answerKeys: z.array(AnswerKeySchema).default([]),
  })
  .strict()
  .superRefine((pkg, ctx) => {
    const exams = new Map(pkg.exams.map((exam) => [exam.id, exam]));
    const passages = new Map<string, (typeof pkg.passages)[number]>();
    const questions = new Map<string, (typeof pkg.questions)[number]>();

    pkg.exams.forEach((exam, index) => {
      if (exams.size !== pkg.exams.length && pkg.exams.findIndex((e) => e.id === exam.id) !== index) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['exams', index, 'id'], message: 'ID de prova duplicado' });
      }
    });

    pkg.passages.forEach((passage, index) => {
      if (passages.has(passage.id)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['passages', index, 'id'], message: 'ID de texto base duplicado' });
      }
      passages.set(passage.id, passage);
      const exam = exams.get(passage.examId);
      if (!exam) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['passages', index, 'examId'], message: 'Prova inexistente no pacote' });
      } else if (exam.year !== passage.year || exam.level !== passage.level) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['passages', index], message: 'Ano/nível do texto base divergem da prova' });
      }
    });

    pkg.questions.forEach((question, index) => {
      const path = ['questions', index];
      if (questions.has(question.id)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'id'], message: 'ID de questão duplicado' });
      }
      questions.set(question.id, question);

      if (question.passageId && !passages.has(question.passageId)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'passageId'], message: 'Texto base inexistente no pacote' });
      }

      if (question.origin === 'OFFICIAL') {
        if (!question.examId) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'examId'], message: 'Questão OFICIAL exige examId' });
        } else {
          const exam = exams.get(question.examId);
          if (!exam) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'examId'], message: 'Prova inexistente no pacote' });
          } else {
            if (question.year && question.year !== exam.year) {
              ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'year'], message: 'Ano diverge da prova' });
            }
            if (question.level !== exam.level) {
              ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'level'], message: 'Nível diverge da prova' });
            }
            const passage = question.passageId ? passages.get(question.passageId) : undefined;
            if (passage && passage.examId !== exam.id) {
              ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'passageId'], message: 'Texto base pertence a outra prova' });
            }
          }
        }
        if (question.approved === false) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'approved'], message: 'Questão OFICIAL não pode estar reprovada' });
        }
      } else {
        if (question.examId) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...path, 'examId'], message: 'Questão INÉDITA não deve ter examId' });
        }
      }
    });

    pkg.questions.forEach((question, index) => {
      if (
        question.origin === 'AI_GENERATED' &&
        question.styleReferenceId &&
        !questions.has(question.styleReferenceId)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['questions', index, 'styleReferenceId'],
          message: 'Referência de estilo deve apontar para questão oficial do mesmo pacote',
        });
      }
    });

    pkg.answerKeys.forEach((key, keyIndex) => {
      const exam = exams.get(key.examId);
      if (!exam) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['answerKeys', keyIndex, 'examId'], message: 'Prova inexistente no pacote' });
        return;
      }
      const seenNumbers = new Set<number>();
      key.answers.forEach((entry, entryIndex) => {
        if (seenNumbers.has(entry.number)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['answerKeys', keyIndex, 'answers', entryIndex, 'number'], message: 'Número de questão duplicado no gabarito' });
        }
        seenNumbers.add(entry.number);
        const matched = pkg.questions.find(
          (q) => q.origin === 'OFFICIAL' && q.examId === exam.id && q.questionNumber === entry.number,
        );
        if (matched && matched.correctOption !== entry.option) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['answerKeys', keyIndex, 'answers', entryIndex, 'option'], message: `Gabarito diverge da questão ${entry.number}` });
        }
      });
    });
  });

export type ExamPackage = z.infer<typeof ExamPackageSchema>;
export type PackageExam = z.infer<typeof ExamSchema>;
export type PackagePassage = z.infer<typeof PassageSchema>;
export type PackageQuestion = z.infer<typeof QuestionSchema>;
export type PackageAnswerKey = z.infer<typeof AnswerKeySchema>;
