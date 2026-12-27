import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useTheme } from '@/app/theme/ThemeProvider';

export interface EvolutionPoint {
  label: string;
  percent: number;
}

export function EvolutionChart({ points }: { points: EvolutionPoint[] }) {
  const theme = useTheme();
  if (points.length === 0) {
    return <Text style={[styles.empty, { color: theme.textMuted }]}>Nenhum simulado concluído ainda.</Text>;
  }

  const width = 320;
  const height = 150;
  const padding = 24;
  const usableW = width - padding * 2;
  const usableH = height - padding * 2;
  const coords = points.map((point, index) => {
    const x =
      points.length === 1
        ? width / 2
        : padding + (index / (points.length - 1)) * usableW;
    const y = padding + usableH * (1 - Math.min(100, Math.max(0, point.percent)) / 100);
    return { x, y, point };
  });

  return (
    <View style={styles.container}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line
          x1={padding}
          y1={padding + usableH * 0.25}
          x2={width - padding}
          y2={padding + usableH * 0.25}
          stroke={theme.border}
          strokeDasharray="4 4"
        />
        <Line
          x1={padding}
          y1={padding + usableH * 0.5}
          x2={width - padding}
          y2={padding + usableH * 0.5}
          stroke={theme.border}
          strokeDasharray="4 4"
        />
        <Line
          x1={padding}
          y1={padding + usableH * 0.75}
          x2={width - padding}
          y2={padding + usableH * 0.75}
          stroke={theme.border}
          strokeDasharray="4 4"
        />
        {coords.length > 1 ? (
          <Polyline
            points={coords.map((c) => `${c.x},${c.y}`).join(' ')}
            fill="none"
            stroke={theme.primary}
            strokeWidth={2.5}
          />
        ) : null}
        {coords.map((c, index) => (
          <Circle key={`${c.point.label}-${index}`} cx={c.x} cy={c.y} r={4} fill={theme.primary} />
        ))}
      </Svg>
      <View style={styles.labels}>
        {points.map((point, index) => (
          <Text key={`${point.label}-${index}`} style={[styles.label, { color: theme.textMuted }]}>
            {point.label}: {point.percent.toFixed(1).replace('.', ',')}%
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  labels: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  label: { fontSize: 11 },
  empty: { fontSize: 14, fontStyle: 'italic' },
});
