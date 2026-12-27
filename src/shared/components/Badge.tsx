import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import type { QuestionOrigin } from '@/shared/types/domain';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'official' | 'generated';

const LABELS: Record<BadgeTone, string> = {
  neutral: '',
  success: 'FORTE',
  warning: 'ATENÇÃO',
  danger: 'CRÍTICO',
  info: 'INFO',
  official: 'OFICIAL',
  generated: 'INÉDITA / IA',
};

export function Badge({ tone, label }: { tone: BadgeTone; label?: string }) {
  const theme = useTheme();
  const text = label ?? LABELS[tone];

  const color =
    tone === 'success'
      ? theme.success
      : tone === 'warning'
        ? theme.warning
        : tone === 'danger'
          ? theme.danger
          : tone === 'info'
            ? theme.info
            : tone === 'official'
              ? theme.official
              : tone === 'generated'
                ? theme.generated
                : theme.textMuted;

  const background =
    tone === 'success'
      ? theme.successBg
      : tone === 'warning'
        ? theme.warningBg
        : tone === 'danger'
          ? theme.dangerBg
          : tone === 'info'
            ? theme.infoBg
            : tone === 'generated'
              ? theme.surfaceAlt
              : theme.surfaceAlt;

  return (
    <View style={[styles.badge, { backgroundColor: background, borderColor: color }]}>
      <Text style={[styles.text, { color }]}>{text}</Text>
    </View>
  );
}

export function OriginBadge({ origin }: { origin: QuestionOrigin }) {
  return <Badge tone={origin === 'OFFICIAL' ? 'official' : 'generated'} />;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
