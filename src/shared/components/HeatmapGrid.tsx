import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import type { PerformanceClass } from '@/shared/types/domain';

export interface HeatmapCell {
  key: string;
  label: string;
  accuracy: number;
  classification: PerformanceClass;
  attempts: number;
}

export function HeatmapGrid({ cells }: { cells: HeatmapCell[] }) {
  const theme = useTheme();
  if (cells.length === 0) {
    return <Text style={[styles.empty, { color: theme.textMuted }]}>Sem respostas registradas.</Text>;
  }
  return (
    <View style={styles.grid}>
      {cells.map((cell) => {
        const background =
          cell.classification === 'STRONG'
            ? theme.successBg
            : cell.classification === 'CRITICAL'
              ? theme.dangerBg
              : theme.warningBg;
        const color =
          cell.classification === 'STRONG'
            ? theme.success
            : cell.classification === 'CRITICAL'
              ? theme.danger
              : theme.warning;
        return (
          <View key={cell.key} style={[styles.cell, { backgroundColor: background }]}>
            <Text style={[styles.label, { color }]} numberOfLines={2}>
              {cell.label}
            </Text>
            <Text style={[styles.value, { color }]}>
              {cell.accuracy.toFixed(0)}% ({cell.attempts})
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: {
    width: '47%',
    minHeight: 64,
    borderRadius: 10,
    padding: 10,
    justifyContent: 'space-between',
  },
  label: { fontSize: 12, fontWeight: '700' },
  value: { fontSize: 12, fontWeight: '600' },
  empty: { fontSize: 14, fontStyle: 'italic' },
});
