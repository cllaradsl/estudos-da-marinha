import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppState } from '@/app/store/appState';
import { useSettings } from '@/app/store/settings';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Chip } from '@/shared/components/Chip';
import { Screen } from '@/shared/components/Screen';
import { BLOCK_LABELS } from '@/shared/constants';
import { generateWeeklyPlan } from '@/services/calculation/studyPlan';
import { normalizeIncidence } from '@/services/calculation/mockAssembly';
import { listQuestions } from '@/services/db/repositories/questions';
import { listDueReviews } from '@/services/db/repositories/reviews';
import { listStudyPlanBlocks, replaceStudyPlanBlocks, setBlockCompleted } from '@/services/db/repositories/studyPlan';
import { listTopicStats } from '@/services/db/repositories/topicStats';
import { startOfWeekISO, todayISODate, weekdayShort } from '@/shared/utils/dates';
import type { StudyPlanBlock } from '@/shared/types/domain';

const MINUTE_OPTIONS = [45, 60, 90, 120, 150, 180];
const DAYS = [0, 1, 2, 3, 4, 5, 6];

export function StudyPlanScreen() {
  const theme = useTheme();
  const availability = useSettings((state) => state.availability);
  const setAvailability = useSettings((state) => state.setAvailability);
  const level = useSettings((state) => state.level);
  const datasetVersion = useAppState((state) => state.datasetVersion);
  const bumpDatasetVersion = useAppState((state) => state.bumpDatasetVersion);
  const weekStart = startOfWeekISO(todayISODate());
  const today = new Date(`${todayISODate()}T12:00:00`).getDay();

  const [blocks, setBlocks] = useState<StudyPlanBlock[]>([]);
  const [regenerating, setRegenerating] = useState(false);

  const refresh = useCallback(async () => {
    const loaded = await listStudyPlanBlocks(weekStart);
    setBlocks(loaded);
  }, [weekStart]);

  useEffect(() => {
    void refresh();
  }, [refresh, datasetVersion]);

  function toggleDay(day: number) {
    const days = availability.daysOfWeek.includes(day)
      ? availability.daysOfWeek.filter((d) => d !== day)
      : [...availability.daysOfWeek, day].sort((a, b) => a - b);
    setAvailability({ ...availability, daysOfWeek: days });
  }

  async function regenerate() {
    setRegenerating(true);
    try {
      const [questions, stats, reviews] = await Promise.all([
        listQuestions({ level, approvedOnly: true }),
        listTopicStats(level),
        listDueReviews(),
      ]);
      const next = generateWeeklyPlan({
        incidenceByTopic: normalizeIncidence(questions),
        topicStats: stats,
        dueReviewCount: reviews.length,
        availability,
        weekStart,
      });
      await replaceStudyPlanBlocks(weekStart, next);
      await refresh();
    } finally {
      setRegenerating(false);
    }
  }

  async function toggleCompleted(block: StudyPlanBlock) {
    await setBlockCompleted(block.id, !block.completed);
    await refresh();
    bumpDatasetVersion();
  }

  return (
    <Screen title="Rotina de estudos" subtitle="Pesos de incidência 2024–2026 + taxa de erro + revisão espaçada">
      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Disponibilidade</Text>
        <Text style={[styles.caption, { color: theme.textMuted }]}>Minutos por dia de estudo</Text>
        <View style={styles.chipsRow}>
          {MINUTE_OPTIONS.map((minutes) => (
            <Chip
              key={minutes}
              label={`${minutes} min`}
              selected={availability.minutesPerDay === minutes}
              onPress={() => setAvailability({ ...availability, minutesPerDay: minutes })}
            />
          ))}
        </View>
        <Text style={[styles.caption, { color: theme.textMuted }]}>Dias da semana</Text>
        <View style={styles.chipsRow}>
          {DAYS.map((day) => (
            <Chip
              key={day}
              label={weekdayShort(day)}
              selected={availability.daysOfWeek.includes(day)}
              onPress={() => toggleDay(day)}
            />
          ))}
        </View>
        <View style={styles.action}>
          <Button label={regenerating ? "Recalculando…" : "Recalcular cronograma"} onPress={() => void regenerate()} disabled={regenerating} />
        </View>
        {availability.minutesPerDay < 120 ? (
          <Text style={[styles.note, { color: theme.warning }]}>
            Reserve ao menos 120 min/dia para incluir o bloco de simulado de 40 questões na semana.
          </Text>
        ) : null}
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Cronograma da semana</Text>
        <Text style={[styles.caption, { color: theme.textMuted }]}>
          Teoria curta + bateria direcionada + revisão espaçada + simulado de 40 questões.
        </Text>
        {blocks.length === 0 ? (
          <Text style={[styles.caption, { color: theme.textMuted }]}>
            Nenhum cronograma gerado ainda. Clique em “Recalcular cronograma” acima.
          </Text>
        ) : (
          DAYS.map((day) => {
            const dayBlocks = blocks.filter((block) => block.dayIndex === day);
            if (dayBlocks.length === 0) return null;
            return (
              <View key={day} style={styles.daySection}>
                <View style={styles.dayHeader}>
                  <Text style={[styles.dayTitle, { color: theme.primary }]}>
                    {weekdayShort(day)} {day === today ? '(hoje)' : ''}
                  </Text>
                  <Text style={[styles.caption, { color: theme.textMuted }]}>
                    {dayBlocks.reduce((sum, b) => sum + b.estimatedMinutes, 0)} min
                  </Text>
                </View>
                {dayBlocks.map((block) => (
                  <View key={block.id} style={styles.blockRow}>
                    <View style={styles.blockInfo}>
                      <Text style={[styles.blockTitle, { color: theme.text }]}>
                        {BLOCK_LABELS[block.blockType]}
                        {block.topic ? ` · ${block.topic}` : ''}
                      </Text>
                      <Text style={[styles.caption, { color: theme.textMuted }]}>
                        {block.estimatedMinutes} min
                        {block.questionCount > 0 ? ` · ${block.questionCount} questões` : ''}
                      </Text>
                    </View>
                    <Badge
                      tone={block.completed ? 'success' : 'neutral'}
                      label={block.completed ? 'FEITO' : 'PENDENTE'}
                    />
                    <Button
                      label={block.completed ? 'Desmarcar' : 'Concluir'}
                      variant="ghost"
                      onPress={() => void toggleCompleted(block)}
                    />
                  </View>
                ))}
              </View>
            );
          })
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  caption: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  action: { marginTop: 14 },
  note: { fontSize: 12, lineHeight: 17, marginTop: 10 },
  daySection: { marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#D5DCE633' },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dayTitle: { fontSize: 14, fontWeight: '700' },
  blockRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  blockInfo: { flex: 1 },
  blockTitle: { fontSize: 13, fontWeight: '600' },
});
