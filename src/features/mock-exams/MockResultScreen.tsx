import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import type { StackProps } from '@/app/navigation/types';
import { useSettings } from '@/app/store/settings';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { HeatmapGrid } from '@/shared/components/HeatmapGrid';
import { Screen } from '@/shared/components/Screen';
import { MODE_LABELS } from '@/shared/constants';
import { buildSubjectPerformance, calculateSessionSummary, type SessionSummary, type SubjectPerformance } from '@/services/calculation/performance';
import { listAnswersBySession } from '@/services/db/repositories/answers';
import { getQuestionsByIds } from '@/services/db/repositories/questions';
import { getSessionById } from '@/services/db/repositories/sessions';
import { formatDuration } from '@/shared/utils/formatTime';
import { formatPercent } from '@/shared/utils/percent';

export function MockResultScreen({ route }: StackProps<'MockResult'>) {
  const { sessionId } = route.params;
  const theme = useTheme();
  const navigation = useAppNavigation();
  const thresholds = useSettings((state) => state.thresholds);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [subjects, setSubjects] = useState<SubjectPerformance[]>([]);
  const [mode, setMode] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getSessionById(sessionId), listAnswersBySession(sessionId)]).then(
      async ([session, answers]) => {
        if (!session || !active) return;
        const questions = await getQuestionsByIds(session.questionIds);
        const map = new Map(questions.map((q) => [q.id, q]));
        const contexts = answers
          .map((answer) => {
            const question = map.get(answer.questionId);
            return question ? { answer, question } : null;
          })
          .filter((ctx): ctx is NonNullable<typeof ctx> => ctx !== null);
        if (!active) return;
        setSummary(calculateSessionSummary(session, contexts));
        setSubjects(buildSubjectPerformance(contexts, thresholds));
        setMode(MODE_LABELS[session.mode] ?? session.mode);
      },
    );
    return () => {
      active = false;
    };
  }, [sessionId, thresholds]);

  return (
    <Screen title="Resultado do simulado" subtitle={mode}>
      {!summary ? (
        <Text style={[styles.loading, { color: theme.textMuted }]}>Calculando resultado…</Text>
      ) : (
        <>
          <Card>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Nota</Text>
            <Text style={[styles.score, { color: theme.primary }]}>
              {summary.score}/{summary.totalQuestions} · {formatPercent(summary.scorePct)}
            </Text>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              Respondidas: {summary.answered} · Em branco: {summary.unanswered} · Erros: {summary.wrong}
            </Text>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              Duração: {formatDuration(summary.durationSec)} · Tempo médio:{' '}
              {summary.avgSecondsPerQuestion === null ? '—' : `${summary.avgSecondsPerQuestion}s`} / questão
            </Text>
          </Card>

          <Card>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Desempenho por origem</Text>
            <View style={styles.originRow}>
              <Badge tone="official" />
              <Text style={[styles.originText, { color: theme.text }]}>
                {summary.official.correct}/{summary.official.attempts} ·{' '}
                {formatPercent(summary.official.accuracy)}
              </Text>
            </View>
            <View style={styles.originRow}>
              <Badge tone="generated" />
              <Text style={[styles.originText, { color: theme.text }]}>
                {summary.generated.correct}/{summary.generated.attempts} ·{' '}
                {formatPercent(summary.generated.accuracy)}
              </Text>
            </View>
          </Card>

          <Card>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Desempenho por assunto</Text>
            <Text style={[styles.caption, { color: theme.textMuted }]}>
              Forte ≥ {thresholds.strongMin}% · Crítico &lt; {thresholds.criticalMax}%
            </Text>
            <View style={styles.spacing} />
            <HeatmapGrid
              cells={subjects.map((subject) => ({
                key: subject.topic,
                label: subject.topic,
                accuracy: subject.accuracy,
                classification: subject.classification,
                attempts: subject.attempts,
              }))}
            />
          </Card>

          <Button label="Ver gabarito comentado" onPress={() => navigation.navigate('MockReview', { sessionId })} />
          <Button
            label="Gerar revisão das minhas falhas"
            variant="secondary"
            onPress={() => navigation.navigate('MistakeReview')}
          />
          <Button label="Voltar ao início" variant="ghost" onPress={() => navigation.navigate('Tabs')} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { fontSize: 14, fontStyle: 'italic' },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  score: { fontSize: 30, fontWeight: '800', marginTop: 10 },
  body: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  caption: { fontSize: 12, marginTop: 4 },
  spacing: { height: 12 },
  originRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  originText: { fontSize: 14, fontWeight: '600' },
});
