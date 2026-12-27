import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import { clamp } from '@/shared/utils/percent';

interface ProgressBarProps {
  value: number | null;
  color?: string;
  height?: number;
}

export function ProgressBar({ value, color, height = 8 }: ProgressBarProps) {
  const theme = useTheme();
  const pct = value === null ? 0 : clamp(value, 0, 100);
  return (
    <View style={[styles.track, { height, backgroundColor: theme.surfaceAlt }]}>
      <View
        style={[
          styles.fill,
          { width: `${pct}%`, backgroundColor: color ?? theme.primary, height },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: 999, overflow: 'hidden', flex: 1 },
  fill: { borderRadius: 999 },
});
