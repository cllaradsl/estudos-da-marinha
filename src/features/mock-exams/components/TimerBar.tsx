import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import { formatClock } from '@/shared/utils/formatTime';

export function TimerBar({ remainingSec, answered, total }: { remainingSec: number; answered: number; total: number }) {
  const theme = useTheme();
  const low = remainingSec <= 300;
  return (
    <View style={[styles.bar, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
      <Text style={[styles.text, { color: theme.textMuted }]}>
        Respondidas: {answered}/{total}
      </Text>
      <Text style={[styles.timer, { color: low ? theme.danger : theme.primary }]}>
        ⏱ {formatClock(remainingSec)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  text: { fontSize: 13, fontWeight: '600' },
  timer: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
