import { z } from 'zod';
import type { Question } from '@/shared/types/domain';
import { LevelSchema, OptionKeySchema, OptionSchema } from '@/services/ingestion/schemas';

/**
 * Contrato para rascunhos de questões inéditas geradas com assistência de IA.
 * Nenhum rascunho entra no banco sem revisão humana explícita (approveDraft).
 */
export const GeneratedDraftSchema = z
  .object({
    id: z.string().trim().min(1),
    level: LevelSchema,
    topic: z.string().trim().min(1),
    subtopic: z.string().trim().min(1),
    pattern: z.string().trim().min(1),
    statement: z.string().trim().min(10),
    options: z.array(OptionSchema).length(5),
    correctOption: OptionKeySchema,
    explanation: z.string().trim().min(20, 'Justificativa gramatical/textual obrigatória'),
    styleReferenceId: z.string().trim().min(1),
  })
  .strict();

export type GeneratedDraft = z.infer<typeof GeneratedDraftSchema>;

export function validateDraft(input: unknown): { ok: true; draft: GeneratedDraft } | { ok: false; issues: string[] } {
  const parsed = GeneratedDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => `${i.path.join('.') || '<raiz>'}: ${i.message}`),
    };
  }
  return { ok: true, draft: parsed.data };
}

/** Converte um rascunho validado em questão pendente de aprovação humana. */
export function draftToPendingQuestion(draft: GeneratedDraft, createdAt: string): Question {
  return {
    id: draft.id,
    examId: null,
    questionNumber: null,
    year: null,
    level: draft.level,
    passageId: null,
    topic: draft.topic,
    subtopic: draft.subtopic,
    pattern: draft.pattern,
    origin: 'AI_GENERATED',
    statement: draft.statement,
    options: draft.options,
    correctOption: draft.correctOption,
    explanation: draft.explanation,
    styleReferenceId: draft.styleReferenceId,
    approved: false,
    reviewedBy: null,
    reviewedAt: null,
    createdAt,
  };
}

export function approveDraft(
  question: Question,
  reviewer: string,
  reviewedAt: string = new Date().toISOString(),
): Question {
  if (question.origin !== 'AI_GENERATED') {
    throw new Error('Apenas questões inéditas podem passar por aprovação de rascunho');
  }
  if (!question.explanation || question.explanation.length < 20) {
    throw new Error('Justificativa gramatical/textual é obrigatória antes da aprovação');
  }
  if (!reviewer.trim()) {
    throw new Error('Revisão humana é obrigatória');
  }
  return { ...question, approved: true, reviewedBy: reviewer.trim(), reviewedAt };
}
