import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import { formatPercent } from '@/shared/utils/percent';
import { ProgressBar } from './ProgressBar';

export interface BarListItem {
  label: string;
  count: number;
  percent: number | null;
}

export function BarList({
  items,
  emptyLabel = 'Sem dados carregados.',
}: {
  items: BarListItem[];
  emptyLabel?: string;
}) {
  const theme = useTheme();
  if (items.length === 0) {
    return <Text style={[styles.empty, { color: theme.textMuted }]}>{emptyLabel}</Text>;
  }
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <View key={item.label} style={styles.row}>
          <View style={styles.rowHeader}>
            <Text style={[styles.label, { color: theme.text }]} numberOfLines={2}>
              {item.label}
            </Text>
            <Text style={[styles.value, { color: theme.textMuted }]}>
              {item.count} · {formatPercent(item.percent)}
            </Text>
          </View>
          <ProgressBar value={item.percent} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  row: { gap: 6 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  label: { flex: 1, fontSize: 14, fontWeight: '600' },
  value: { fontSize: 13, fontVariant: ['tabular-nums'] },
  empty: { fontSize: 14, fontStyle: 'italic' },
});
