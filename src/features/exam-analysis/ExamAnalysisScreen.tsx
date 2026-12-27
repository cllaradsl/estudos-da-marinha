import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import { BarList } from '@/shared/components/BarList';
import { Card } from '@/shared/components/Card';
import { Chip } from '@/shared/components/Chip';
import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { ALL_YEARS, patternLabel } from '@/shared/constants';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import { useAppState } from '@/app/store/appState';
import { useDatasetStatus } from '@/shared/hooks/useDatasetStatus';
import type { ExamFilterLevel, ExamYear } from '@/shared/types/domain';
import { buildAnalysisReport, type AnalysisReport } from '@/services/calculation/examAnalysis';
import { countOfficialQuestions, getOfficialDistribution, listDistinctTopics } from '@/services/db/repositories/questions';
import { formatPercent } from '@/shared/utils/percent';
import { DatasetStatusBanner } from './components/DatasetStatusBanner';

const LEVEL_OPTIONS: { value: ExamFilterLevel; label: string }[] = [
  { value: 'AMBOS', label: 'Ambos' },
  { value: 'SUPERIOR', label: 'Superior' },
  { value: 'TECNICO', label: 'Técnico' },
];

export function ExamAnalysisScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const status = useDatasetStatus();
  const datasetVersion = useAppState((state) => state.datasetVersion);

  const [level, setLevel] = useState<ExamFilterLevel>('AMBOS');
  const [years, setYears] = useState<ExamYear[]>([...ALL_YEARS]);
  const [topic, setTopic] = useState<string | null>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const [report, setReport] = useState<AnalysisReport | null>(null);

  useEffect(() => {
    let active = true;
    listDistinctTopics().then((items) => {
      if (active) setTopics(items);
    });
    return () => {
      active = false;
    };
  }, [datasetVersion]);

  useEffect(() => {
    let active = true;
    if (!status || status.empty) {
      setReport(null);
      return;
    }
    const levelFilter = level === 'AMBOS' ? undefined : level;
    Promise.all([
      countOfficialQuestions({ level: levelFilter, years, topic }),
      getOfficialDistribution({ level: levelFilter, years, topic, groupBy: 'topic' }),
      getOfficialDistribution({ level: levelFilter, years, topic, groupBy: 'subtopic' }),
      getOfficialDistribution({ level: levelFilter, years, topic, groupBy: 'pattern' }),
    ]).then(([total, topicCounts, subtopicCounts, patternCounts]) => {
      if (!active) return;
      setReport(
        buildAnalysisReport({
          status,
          filters: { level, years, topic },
          totalOfficialQuestions: total,
          topicCounts,
          subtopicCounts,
          patternCounts,
        }),
      );
    });
    return () => {
      active = false;
    };
  }, [status, level, years, topic]);

  function toggleYear(year: ExamYear) {
    setYears((current) =>
      current.includes(year) ? current.filter((item) => item !== year) : [...current, year].sort(),
    );
  }

  return (
    <Screen title="Análise de provas" subtitle="Incidência verificada em provas oficiais 2024–2026">
      <DatasetStatusBanner status={status} />

      {status?.empty ? (
        <EmptyState
          title="Nenhuma prova oficial carregada"
          description="Os rankings e percentuais ficam bloqueados até a importação de pacotes JSON validados a partir dos PDFs oficiais do portal SSPM/Marinha."
          actionLabel="Importar pacote"
          onAction={() => navigation.navigate('ImportPackage')}
        />
      ) : (
        <>
          <Card>
            <Text style={[styles.label, { color: theme.textMuted }]}>Nível</Text>
            <SegmentedControl options={LEVEL_OPTIONS} value={level} onChange={setLevel} />
            <Text style={[styles.label, { color: theme.textMuted }]}>Anos</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {ALL_YEARS.map((year) => (
                <Chip
                  key={year}
                  label={String(year)}
                  selected={years.includes(year)}
                  onPress={() => toggleYear(year)}
                />
              ))}
            </ScrollView>
            {topics.length > 0 ? (
              <>
                <Text style={[styles.label, { color: theme.textMuted }]}>Assunto (opcional)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <Chip label="Todos" selected={topic === null} onPress={() => setTopic(null)} />
                  {topics.map((item) => (
                    <Chip
                      key={item}
                      label={item}
                      selected={topic === item}
                      onPress={() => setTopic(topic === item ? null : item)}
                    />
                  ))}
                </ScrollView>
              </>
            ) : null}
          </Card>

          {report && report.percentagesAvailable ? (
            <>
              <Card>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Assuntos mais cobrados</Text>
                <Text style={[styles.caption, { color: theme.textMuted }]}>
                  Base: {report.totalOfficialQuestions} questão(ões) oficial(is) no recorte selecionado.
                </Text>
                <View style={styles.spacing} />
                <BarList items={report.topicRanking.map((item) => ({ ...item, label: item.key }))} />
              </Card>

              <Card>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Subtemas</Text>
                <View style={styles.spacing} />
                <BarList items={report.subtopicRanking.map((item) => ({ ...item, label: item.key }))} />
              </Card>

              <Card>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Padrão de cobrança</Text>
                <Text style={[styles.caption, { color: theme.textMuted }]}>
                  Percentuais calculados exclusivamente sobre o dataset oficial ingerido.
                </Text>
                <View style={styles.spacing} />
                <BarList
                  items={report.patternRanking.map((item) => ({
                    ...item,
                    label: patternLabel(item.key),
                  }))}
                />
              </Card>

              {report.topicRanking.length > 0 ? (
                <Text style={[styles.footer, { color: theme.textMuted }]}>
                  Top 1: {report.topicRanking[0]!.key} · {formatPercent(report.topicRanking[0]!.percent)}
                </Text>
              ) : null}
            </>
          ) : (
            <EmptyState
              title="Sem questões oficiais neste filtro"
              description="Ajuste nível/anos ou importe provas oficiais deste recorte. Nenhum percentual estimado é exibido."
            />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '600', marginBottom: 8, marginTop: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  caption: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  spacing: { height: 14 },
  footer: { fontSize: 12, textAlign: 'center' },
});
