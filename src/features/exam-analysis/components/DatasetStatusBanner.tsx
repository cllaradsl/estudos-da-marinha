import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import type { DatasetStatus } from '@/services/calculation/examAnalysis';
import { formatDate } from '@/shared/utils/formatTime';

export function DatasetStatusBanner({ status }: { status: DatasetStatus | null }) {
  const theme = useTheme();
  const navigation = useAppNavigation();

  if (!status) {
    return <Text style={[styles.loading, { color: theme.textMuted }]}>Verificando banco local…</Text>;
  }

  return (
    <Card>
      <View style={styles.row}>
        <Text style={[styles.title, { color: theme.text }]}>Status do dataset (2024–2026)</Text>
        <Badge tone={status.empty ? 'warning' : 'success'} label={status.empty ? 'VAZIO' : 'VERIFICADO'} />
      </View>
      <Text style={[styles.text, { color: theme.textMuted }]}>
        {status.verifiedExamsCount} prova(s) oficial(is) carregada(s) · {status.officialQuestionsCount}{' '}
        questão(ões) oficial(is) · {status.generatedQuestionsCount} inédita(s)
      </Text>
      <Text style={[styles.text, { color: theme.textMuted }]}>
        {status.years.length > 0 ? `Anos: ${status.years.join(', ')} · ` : ''}
        {status.levels.length > 0 ? `Níveis: ${status.levels.join(' / ')}` : 'Nenhum nível carregado'}
        {status.lastImportAt ? ` · Última importação: ${formatDate(status.lastImportAt)}` : ''}
      </Text>
      {status.empty ? (
        <View style={styles.action}>
          <Button label="Importar pacote oficial" onPress={() => navigation.navigate('ImportPackage')} />
          <Text style={[styles.note, { color: theme.textMuted }]}>
            Nenhum percentual ou ranking é exibido até que provas oficiais verificadas sejam importadas.
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  text: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  loading: { fontSize: 13, fontStyle: 'italic' },
  action: { marginTop: 12, gap: 8 },
  note: { fontSize: 12, lineHeight: 17 },
});
