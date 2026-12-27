import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import type { TabParamList } from '@/app/navigation/types';
import { useSettings } from '@/app/store/settings';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';
import { useDatasetStatus } from '@/shared/hooks/useDatasetStatus';
import { BLOCK_LABELS, DEFAULT_QUESTION_COUNT } from '@/shared/constants';
import { calculateSessionSummary, type SessionSummary } from '@/services/calculation/performance';
import { listAnswersBySession } from '@/services/db/repositories/answers';
import { listQuestions } from '@/services/db/repositories/questions';
import { listSessions } from '@/services/db/repositories/sessions';
import { listStudyPlanBlocks } from '@/services/db/repositories/studyPlan';
import { formatDate } from '@/shared/utils/formatTime';
import { formatPercent } from '@/shared/utils/percent';
import { startOfWeekISO, todayISODate, weekdayShort } from '@/shared/utils/dates';
import { DatasetStatusBanner } from '@/features/exam-analysis/components/DatasetStatusBanner';
import { useAppState } from '@/app/store/appState';

export function DashboardScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const tabNavigation = useNavigation<BottomTabNavigationProp<TabParamList>>();
  const level = useSettings((state) => state.level);
  const status = useDatasetStatus();
  const datasetVersion = useAppState((state) => state.datasetVersion);

  const [todayBlocks, setTodayBlocks] = useState<Awaited<ReturnType<typeof listStudyPlanBlocks>>>([]);
  const [lastSummary, setLastSummary] = useState<SessionSummary | null>(null);
  const [availableCount, setAvailableCount] = useState(0);

  useEffect(() => {
    let active = true;
    const today = todayISODate();
    const todayWeekday = new Date(`${today}T12:00:00`).getDay();
    const weekStart = startOfWeekISO(today);

    Promise.all([
      listStudyPlanBlocks(weekStart),
      listSessions(10),
      listQuestions({ level, origin: 'OFFICIAL', approvedOnly: true }),
      listQuestions(),
    ]).then(async ([blocks, sessions, officialQuestions, allQuestions]) => {
      const questionById = new Map(allQuestions.map((q) => [q.id, q]));
      const last = sessions.find((session) => session.status === 'SUBMITTED');
      const summary = last
        ? calculateSessionSummary(
            last,
            (await listAnswersBySession(last.id))
              .map((answer) => {
                const question = questionById.get(answer.questionId);
                return question ? { answer, question } : null;
              })
              .filter((ctx): ctx is NonNullable<typeof ctx> => ctx !== null),
          )
        : null;
      if (!active) return;
      setTodayBlocks(blocks.filter((block) => block.dayIndex === todayWeekday));
      setLastSummary(summary);
      setAvailableCount(officialQuestions.length);
    });
    return () => {
      active = false;
    };
  }, [level, datasetVersion]);

  return (
    <Screen
      title="Estudos da Marinha"
      subtitle={`SMV RM2 · Nível ${level} · Língua Portuguesa`}
      headerRight={
        <Button label="Ajustes" variant="ghost" onPress={() => navigation.navigate('Settings')} />
      }
    >
      <DatasetStatusBanner status={status} />

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Simulado de {DEFAULT_QUESTION_COUNT} questões</Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          {availableCount >= DEFAULT_QUESTION_COUNT
            ? `${availableCount} questões oficiais aprovadas disponíveis para o nível ${level}.`
            : `Apenas ${availableCount} questões oficiais aprovadas para o nível ${level}. Importe mais provas para completar 40.`}
        </Text>
        <View style={styles.action}>
          <Button
            label={status?.empty ? 'Importar provas oficiais' : 'Configurar simulado'}
            onPress={() =>
              status?.empty ? navigation.navigate('ImportPackage') : navigation.navigate('MockSetup')
            }
          />
        </View>
      </Card>

      <Card>
        <View style={styles.row}>
          <Text style={[styles.sectionTitle, { color: theme.text, flex: 1 }]}>Rotina de hoje</Text>
          <Badge tone="info" label={weekdayShort(new Date().getDay())} />
        </View>
        {todayBlocks.length === 0 ? (
          <Text style={[styles.body, { color: theme.textMuted }]}>
            Nenhum bloco agendado para hoje. Defina sua disponibilidade na aba Rotina.
          </Text>
        ) : (
          todayBlocks.map((block) => (
            <View key={block.id} style={styles.blockRow}>
              <Text style={[styles.blockTitle, { color: theme.text }]}>
                {BLOCK_LABELS[block.blockType]}
                {block.topic ? ` · ${block.topic}` : ''}
              </Text>
              <Text style={[styles.body, { color: theme.textMuted }]}>
                {block.estimatedMinutes} min{block.questionCount > 0 ? ` · ${block.questionCount} questões` : ''}
                {block.completed ? ' · concluído' : ''}
              </Text>
            </View>
          ))
        )}
        <View style={styles.action}>
          <Button
            label="Abrir rotina semanal"
            variant="secondary"
            onPress={() => tabNavigation.navigate('Rotina')}
          />
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Último desempenho</Text>
        {lastSummary ? (
          <>
            <Text style={[styles.bigNumber, { color: theme.primary }]}>
              {lastSummary.score}/{lastSummary.totalQuestions} · {formatPercent(lastSummary.scorePct)}
            </Text>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              Tempo médio:{' '}
              {lastSummary.avgSecondsPerQuestion === null
                ? '—'
                : `${lastSummary.avgSecondsPerQuestion}s`}{' '}
              por questão
            </Text>
            <View style={styles.action}>
              <Button
                label="Ver detalhes"
                variant="secondary"
                onPress={() => navigation.navigate('MockResult', { sessionId: lastSummary.sessionId })}
              />
            </View>
          </>
        ) : (
          <EmptyState
            title="Nenhum simulado concluído"
            description="Seu histórico de acertos, tempo médio e evolução aparecerá aqui após o primeiro envio."
          />
        )}
      </Card>
      {status?.lastImportAt ? (
        <Text style={[styles.footer, { color: theme.textMuted }]}>
          Última importação oficial: {formatDate(status.lastImportAt)}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { marginTop: 14 },
  blockRow: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#D5DCE633' },
  blockTitle: { fontSize: 14, fontWeight: '600' },
  bigNumber: { fontSize: 26, fontWeight: '800', marginTop: 8 },
  footer: { fontSize: 12, textAlign: 'center' },
});
