import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import type { TabParamList } from '@/app/navigation/types';
import { useAppState } from '@/app/store/appState';
import { useSettings } from '@/app/store/settings';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { EvolutionChart } from '@/shared/components/EvolutionChart';
import { HeatmapGrid } from '@/shared/components/HeatmapGrid';
import { Screen } from '@/shared/components/Screen';
import { MODE_LABELS } from '@/shared/constants';
import { buildEvolution, buildSubjectPerformance, type SubjectPerformance } from '@/services/calculation/performance';
import { listAnswersBySession } from '@/services/db/repositories/answers';
import { listQuestions } from '@/services/db/repositories/questions';
import { listSessions } from '@/services/db/repositories/sessions';
import type { MockAnswer, MockSession, Question } from '@/shared/types/domain';
import { formatDate } from '@/shared/utils/formatTime';
import { formatPercent } from '@/shared/utils/percent';

export function PerformanceScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const tabNavigation = useNavigation<BottomTabNavigationProp<TabParamList>>();
  const thresholds = useSettings((state) => state.thresholds);
  const datasetVersion = useAppState((state) => state.datasetVersion);
  const [sessions, setSessions] = useState<MockSession[]>([]);
  const [subjects, setSubjects] = useState<SubjectPerformance[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([listSessions(30), listQuestions()]).then(async ([loadedSessions, questions]) => {
      const questionMap = new Map(questions.map((q) => [q.id, q]));
      const submitted = loadedSessions.filter((session) => session.status === 'SUBMITTED');
      const allContexts: { answer: MockAnswer; question: Question }[] = [];
      for (const session of submitted) {
        const answers = await listAnswersBySession(session.id);
        for (const answer of answers) {
          const question = questionMap.get(answer.questionId);
          if (question) allContexts.push({ answer, question });
        }
      }
      if (!active) return;
      setSessions(submitted);
      setSubjects(buildSubjectPerformance(allContexts, thresholds));
    });
    return () => {
      active = false;
    };
  }, [thresholds, datasetVersion]);

  return (
    <Screen title="Desempenho" subtitle="Acertos, evolução e pontos críticos por assunto">
      {sessions.length === 0 ? (
        <EmptyState
          title="Sem histórico de simulados"
          description="Conclua um simulado de 40 questões para visualizar evolução, mapa de calor por assunto e revisão de falhas."
          actionLabel="Ir para o simulado"
          onAction={() => tabNavigation.navigate('Simulado')}
        />
      ) : (
        <>
          <Card>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Evolução</Text>
            <Text style={[styles.caption, { color: theme.textMuted }]}>
              Aproveitamento (%) dos últimos {Math.min(sessions.length, 10)} simulados enviados.
            </Text>
            <View style={styles.spacing} />
            <EvolutionChart points={buildEvolution(sessions.slice(0, 10))} />
          </Card>

          <Card>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Mapa de calor por assunto</Text>
            <Text style={[styles.caption, { color: theme.textMuted }]}>
              Pontos fortes ≥ {thresholds.strongMin}% · Pontos críticos &lt; {thresholds.criticalMax}% (ajustável em Ajustes).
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

          <Button
            label="Gerar revisão das minhas falhas"
            onPress={() => navigation.navigate('MistakeReview')}
          />

          <Card>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Histórico de simulados</Text>
            {sessions.slice(0, 10).map((session) => (
              <View key={session.id} style={styles.historyRow}>
                <View style={styles.historyInfo}>
                  <Text style={[styles.historyTitle, { color: theme.text }]}>
                    {formatDate(session.finishedAt ?? session.startedAt)} · {MODE_LABELS[session.mode]}
                  </Text>
                  <Text style={[styles.caption, { color: theme.textMuted }]}>
                    Nível {session.level} · {session.score}/{session.totalQuestions}
                  </Text>
                </View>
                <Badge
                  tone={(session.scorePct ?? 0) >= thresholds.strongMin ? 'success' : 'neutral'}
                  label={formatPercent(session.scorePct ?? null)}
                />
                <Button
                  label="Ver"
                  variant="ghost"
                  onPress={() =>
                    navigation.navigate('MockResult', { sessionId: session.id })
                  }
                />
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  caption: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  spacing: { height: 12 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#D5DCE633' },
  historyInfo: { flex: 1 },
  historyTitle: { fontSize: 13, fontWeight: '600' },
});
