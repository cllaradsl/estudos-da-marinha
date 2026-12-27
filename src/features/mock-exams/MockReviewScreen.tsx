import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import { OriginBadge } from '@/shared/components/Badge';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import type { MockAnswer, MockQuestionState, Passage, Question } from '@/shared/types/domain';
import { listAnswersBySession, listQuestionStatesBySession } from '@/services/db/repositories/answers';
import { getPassageById } from '@/services/db/repositories/passages';
import { getQuestionsByIds } from '@/services/db/repositories/questions';
import { getSessionById } from '@/services/db/repositories/sessions';
import type { StackProps } from '@/app/navigation/types';

type Filter = 'TODAS' | 'ERRADAS' | 'MARCADAS';

export function MockReviewScreen({ route }: StackProps<'MockReview'>) {
  const { sessionId } = route.params;
  const theme = useTheme();
  const [filter, setFilter] = useState<Filter>('TODAS');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<MockAnswer[]>([]);
  const [states, setStates] = useState<MockQuestionState[]>([]);
  const [passages, setPassages] = useState<Record<string, Passage>>({});

  useEffect(() => {
    let active = true;
    getSessionById(sessionId).then(async (session) => {
      if (!session || !active) return;
      const [loadedQuestions, loadedAnswers, loadedStates] = await Promise.all([
        getQuestionsByIds(session.questionIds),
        listAnswersBySession(sessionId),
        listQuestionStatesBySession(sessionId),
      ]);
      const passageIds = [...new Set(loadedQuestions.map((q) => q.passageId).filter((id): id is string => Boolean(id)))];
      const loadedPassages = await Promise.all(passageIds.map((id) => getPassageById(id)));
      const passageMap: Record<string, Passage> = {};
      loadedPassages.forEach((passage) => {
        if (passage) passageMap[passage.id] = passage;
      });
      if (!active) return;
      setQuestions(loadedQuestions);
      setAnswers(loadedAnswers);
      setStates(loadedStates);
      setPassages(passageMap);
    });
    return () => {
      active = false;
    };
  }, [sessionId]);

  const answerByQuestion = new Map(answers.map((a) => [a.questionId, a]));
  const flaggedSet = new Set(states.filter((s) => s.flaggedReview).map((s) => s.questionId));

  const visible = questions.filter((question) => {
    if (filter === 'ERRADAS') {
      const answer = answerByQuestion.get(question.id);
      return !answer || !answer.isCorrect;
    }
    if (filter === 'MARCADAS') return flaggedSet.has(question.id);
    return true;
  });

  return (
    <Screen title="Gabarito comentado" subtitle={`${visible.length} questão(ões) exibida(s)`}>
      <SegmentedControl<Filter>
        options={[
          { value: 'TODAS', label: 'Todas' },
          { value: 'ERRADAS', label: 'Erradas / em branco' },
          { value: 'MARCADAS', label: 'Marcadas' },
        ]}
        value={filter}
        onChange={setFilter}
      />

      {visible.map((question) => {
        const answer = answerByQuestion.get(question.id);
        const passage = question.passageId ? passages[question.passageId] : null;
        return (
          <Card key={question.id}>
            <View style={styles.row}>
              <Text style={[styles.meta, { color: theme.textMuted }]}>
                #{question.questionNumber ?? '—'} · {question.topic} / {question.subtopic}
              </Text>
              <OriginBadge origin={question.origin} />
            </View>
            {passage ? (
              <View style={styles.passage}>
                <Text style={[styles.passageLabel, { color: theme.primary }]}>Texto base</Text>
                <Text style={[styles.passageText, { color: theme.textMuted }]}>{passage.bodyText}</Text>
              </View>
            ) : null}
            <Text style={[styles.statement, { color: theme.text }]}>{question.statement}</Text>
            {question.options.map((option) => {
              const isCorrect = option.key === question.correctOption;
              const isSelected = answer?.selectedOption === option.key;
              const label = isCorrect ? '✓ Gabarito' : isSelected ? '✗ Sua marcação' : '';
              return (
                <View
                  key={option.key}
                  style={[
                    styles.option,
                    {
                      borderColor: isCorrect ? theme.success : isSelected ? theme.danger : theme.border,
                      backgroundColor: isCorrect ? theme.successBg : isSelected ? theme.dangerBg : theme.surface,
                    },
                  ]}
                >
                  <Text style={[styles.optionText, { color: theme.text }]}>
                    {option.key}) {option.text}
                  </Text>
                  {label ? (
                    <Text
                      style={[
                        styles.optionTag,
                        { color: isCorrect ? theme.success : theme.danger },
                      ]}
                    >
                      {label}
                    </Text>
                  ) : null}
                </View>
              );
            })}
            <View style={styles.explanationBox}>
              <Text style={[styles.explanationLabel, { color: theme.text }]}>Comentário</Text>
              <Text style={[styles.explanation, { color: theme.textMuted }]}>
                {question.explanation || 'Sem comentário disponível para esta questão.'}
              </Text>
            </View>
          </Card>
        );
      })}
      {visible.length === 0 ? (
        <Text style={[styles.meta, { color: theme.textMuted }]}>Nenhuma questão neste filtro.</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  meta: { fontSize: 12, flex: 1 },
  passage: { marginTop: 10, padding: 10, borderRadius: 8, borderWidth: 1, borderStyle: 'dashed' },
  passageLabel: { fontSize: 11, fontWeight: '700' },
  passageText: { fontSize: 12, lineHeight: 18, marginTop: 6 },
  statement: { fontSize: 14, lineHeight: 20, fontWeight: '600', marginTop: 10 },
  option: { borderWidth: 1, borderRadius: 8, padding: 10, marginTop: 8 },
  optionText: { fontSize: 13, lineHeight: 18 },
  optionTag: { fontSize: 11, fontWeight: '700', marginTop: 4 },
  explanationBox: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#D5DCE633' },
  explanationLabel: { fontSize: 12, fontWeight: '700' },
  explanation: { fontSize: 13, lineHeight: 19, marginTop: 4 },
});
