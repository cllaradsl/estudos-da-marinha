import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import { useSettings } from '@/app/store/settings';
import { useTheme } from '@/app/theme/ThemeProvider';
import { OriginBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { StackHeader } from '@/shared/components/StackHeader';
import type { Question } from '@/shared/types/domain';
import { buildMistakeReviewIds } from '@/services/calculation/spacedRepetition';
import { listAnswersBySession } from '@/services/db/repositories/answers';
import { getQuestionsByIds } from '@/services/db/repositories/questions';
import { listDueReviews } from '@/services/db/repositories/reviews';
import { listSessions } from '@/services/db/repositories/sessions';

export function MistakeReviewScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const setMockMode = useSettings((state) => state.setMockMode);
  const [items, setItems] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([listSessions(10), listDueReviews()]).then(async ([sessions, dueReviews]) => {
      const last = sessions.find((session) => session.status === 'SUBMITTED');
      const answers = last ? await listAnswersBySession(last.id) : [];
      const ids = buildMistakeReviewIds({
        answers,
        sessionQuestionIds: last?.questionIds ?? [],
        dueReviewIds: dueReviews.map((review) => review.questionId),
        limit: 40,
      });
      const questions = await getQuestionsByIds(ids);
      if (!active) return;
      setItems(questions);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <StackHeader title="Revisão das minhas falhas" subtitle="Erros, em branco e revisões vencidas" />
      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <Text style={[styles.loading, { color: theme.textMuted }]}>Preparando revisão…</Text>
        ) : items.length === 0 ? (
          <EmptyState
            title="Nenhuma falha pendente"
            description="Conclua um simulado para que suas questões erradas e revisões espaçadas apareçam aqui."
          />
        ) : (
          <>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              {items.length} questão(ões) selecionada(s) · Ordem: erradas, em branco, revisões vencidas.
            </Text>
            <Button
              label="Treinar falhas em simulado (FOCO_EM_FALHAS)"
              onPress={() => {
                setMockMode('FOCO_EM_FALHAS');
                navigation.navigate('MockSetup');
              }}
            />
            {items.map((question, index) => (
              <Card key={question.id}>
                <View style={styles.row}>
                  <Text style={[styles.meta, { color: theme.textMuted }]}>
                    {index + 1}. {question.topic} / {question.subtopic}
                  </Text>
                  <OriginBadge origin={question.origin} />
                </View>
                <Text style={[styles.statement, { color: theme.text }]}>{question.statement}</Text>
                <Text style={[styles.explanation, { color: theme.textMuted }]}>
                  Gabarito: {question.correctOption}) ·{' '}
                  {question.explanation || 'Sem comentário disponível.'}
                </Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  subtitle: { fontSize: 12, lineHeight: 17 },
  loading: { fontSize: 14, fontStyle: 'italic' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  meta: { fontSize: 12, flex: 1 },
  statement: { fontSize: 14, lineHeight: 20, fontWeight: '600', marginTop: 10 },
  explanation: { fontSize: 12, lineHeight: 18, marginTop: 8 },
});
