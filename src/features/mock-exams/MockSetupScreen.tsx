import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import { useAppState } from '@/app/store/appState';
import { useSettings } from '@/app/store/settings';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Badge, OriginBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { DEFAULT_QUESTION_COUNT, MODE_LABELS } from '@/shared/constants';
import { useDatasetStatus } from '@/shared/hooks/useDatasetStatus';
import type { MockMode, MockSession, Question } from '@/shared/types/domain';
import {
  assembleMockExam,
  normalizeIncidence,
  type MockAssemblyResult,
} from '@/services/calculation/mockAssembly';
import { makeId, nowISO } from '@/services/db/helpers';
import { listQuestions } from '@/services/db/repositories/questions';
import { listTopicStats } from '@/services/db/repositories/topicStats';
import { insertSession, listSessions } from '@/services/db/repositories/sessions';

const MODE_OPTIONS: { value: MockMode; label: string }[] = [
  { value: 'OFICIAL', label: 'Oficial' },
  { value: 'HIBRIDO', label: 'Híbrido' },
  { value: 'FOCO_EM_FALHAS', label: 'Foco em falhas' },
];

const TIMER_OPTIONS = [120, 150, 180];

export function MockSetupScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const status = useDatasetStatus();
  const datasetVersion = useAppState((state) => state.datasetVersion);
  const setActiveSessionId = useAppState((state) => state.setActiveSessionId);
  const level = useSettings((state) => state.level);
  const setLevel = useSettings((state) => state.setLevel);
  const mode = useSettings((state) => state.mockMode);
  const setMode = useSettings((state) => state.setMockMode);
  const timerMinutes = useSettings((state) => state.timerMinutes);
  const setTimerMinutes = useSettings((state) => state.setTimerMinutes);
  const hybridGeneratedRatio = useSettings((state) => state.hybridGeneratedRatio);

  const [pool, setPool] = useState<Question[]>([]);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof listTopicStats>>>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      listQuestions({ level, approvedOnly: true }),
      listTopicStats(level),
      listSessions(3),
    ]).then(([questions, topicStats, sessions]) => {
      if (!active) return;
      setPool(questions);
      setStats(topicStats);
      setRecentIds(sessions.flatMap((session) => session.questionIds).slice(0, 80));
    });
    return () => {
      active = false;
    };
  }, [level, datasetVersion]);

  const preview: MockAssemblyResult = useMemo(
    () =>
      assembleMockExam({
        questions: pool,
        mode,
        count: DEFAULT_QUESTION_COUNT,
        topicStats: stats,
        incidenceByTopic: normalizeIncidence(pool),
        recentQuestionIds: recentIds,
        generatedRatio: hybridGeneratedRatio,
        rng: () => 0.5, // prévia determinística; a montagem real usa aleatoriedade
      }),
    [pool, mode, stats, recentIds, hybridGeneratedRatio],
  );

  async function startMock() {
    if (!preview.canStart || starting) return;
    setStarting(true);
    const session: MockSession = {
      id: makeId('mock'),
      mode,
      level,
      totalQuestions: DEFAULT_QUESTION_COUNT,
      timerLimitSec: timerMinutes * 60,
      questionIds: preview.questions.map((q) => q.id),
      startedAt: nowISO(),
      status: 'IN_PROGRESS',
    };
    try {
      await insertSession(session);
      setActiveSessionId(session.id);
      navigation.navigate('MockRunning', { sessionId: session.id });
    } finally {
      setStarting(false);
    }
  }

  return (
    <Screen title="Configurar simulado" subtitle={`${DEFAULT_QUESTION_COUNT} questões de Língua Portuguesa`}>
      {status?.empty ? (
        <EmptyState
          title="Banco oficial vazio"
          description="Importe provas oficiais 2024–2026 antes de iniciar um simulado. Nenhuma questão é inventada para preencher o caderno."
          actionLabel="Importar pacote"
          onAction={() => navigation.navigate('ImportPackage')}
        />
      ) : (
        <>
          <Card>
            <Text style={[styles.label, { color: theme.textMuted }]}>Nível</Text>
            <SegmentedControl
              options={[
                { value: 'SUPERIOR' as const, label: 'Superior' },
                { value: 'TECNICO' as const, label: 'Técnico' },
              ]}
              value={level}
              onChange={setLevel}
            />
            <Text style={[styles.label, { color: theme.textMuted }]}>Modo de montagem</Text>
            <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={setMode} />
            <Text style={[styles.caption, { color: theme.textMuted }]}>{MODE_LABELS[mode]}</Text>

            <Text style={[styles.label, { color: theme.textMuted }]}>Tempo limite</Text>
            <View style={styles.row}>
              {TIMER_OPTIONS.map((minutes) => (
                <Button
                  key={minutes}
                  label={`${minutes} min (${minutes / 60}h)`}
                  variant={timerMinutes === minutes ? 'primary' : 'secondary'}
                  onPress={() => setTimerMinutes(minutes)}
                  style={styles.timerButton}
                />
              ))}
            </View>
          </Card>

          <Card>
            <View style={styles.headerRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Composição prevista</Text>
              <Badge tone={preview.canStart ? 'success' : 'danger'} label={preview.canStart ? 'PRONTO' : 'INCOMPLETO'} />
            </View>
            <Text style={[styles.caption, { color: theme.textMuted }]}>
              {preview.questions.length} de {DEFAULT_QUESTION_COUNT} questões disponíveis
            </Text>
            <View style={styles.originRow}>
              <OriginBadge origin="OFFICIAL" />
              <Text style={[styles.count, { color: theme.text }]}>{preview.composition.official}</Text>
              <OriginBadge origin="AI_GENERATED" />
              <Text style={[styles.count, { color: theme.text }]}>{preview.composition.generated}</Text>
            </View>
            {preview.warnings.map((warning) => (
              <Text key={warning} style={[styles.warning, { color: theme.warning }]}>
                ⚠ {warning}
              </Text>
            ))}
            {!preview.canStart ? (
              <Text style={[styles.caption, { color: theme.textMuted }]}>
                O simulado de {DEFAULT_QUESTION_COUNT} questões só inicia com o caderno completo. Importe mais provas no nível {level} ou ajuste o modo.
              </Text>
            ) : null}
            <View style={styles.action}>
              <Button label="Iniciar simulado" disabled={!preview.canStart || starting} onPress={startMock} />
            </View>
          </Card>

          {pool.length > 0 ? (
            <Text style={[styles.footer, { color: theme.textMuted }]}>
              Todas as questões exibem badge OFICIAL ou INÉDITA / IA durante a resolução e o gabarito.
            </Text>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '600', marginBottom: 8, marginTop: 14 },
  caption: { fontSize: 12, lineHeight: 17, marginTop: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  timerButton: { flex: 1 },
  originRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  count: { fontSize: 15, fontWeight: '700' },
  warning: { fontSize: 12, lineHeight: 17, marginTop: 8 },
  action: { marginTop: 16 },
  footer: { fontSize: 12, textAlign: 'center' },
});
