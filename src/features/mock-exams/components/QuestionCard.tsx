import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import { OriginBadge } from '@/shared/components/Badge';
import type { OptionKey, Passage, Question } from '@/shared/types/domain';

interface QuestionCardProps {
  question: Question;
  passage?: Passage | null;
  index: number;
  total: number;
  selectedOption?: OptionKey | null;
  flagged: boolean;
  onSelect: (option: OptionKey) => void;
  onToggleFlag: () => void;
}

export function QuestionCard({
  question,
  passage,
  index,
  total,
  selectedOption,
  flagged,
  onSelect,
  onToggleFlag,
}: QuestionCardProps) {
  const theme = useTheme();
  const [passageExpanded, setPassageExpanded] = useState(true);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.meta, { color: theme.textMuted }]}>
          Questão {index + 1} de {total} · {question.topic} / {question.subtopic}
        </Text>
        <OriginBadge origin={question.origin} />
      </View>

      {passage ? (
        <View style={styles.passageBox}>
          <Pressable onPress={() => setPassageExpanded((v) => !v)}>
            <Text style={[styles.passageTitle, { color: theme.primary }]}>
              {passageExpanded ? 'Ocultar texto base ▴' : 'Mostrar texto base ▾'}
            </Text>
          </Pressable>
          {passageExpanded ? (
            <Text style={[styles.passageText, { color: theme.text }]}>{passage.bodyText}</Text>
          ) : null}
        </View>
      ) : null}

      <Text style={[styles.statement, { color: theme.text }]}>{question.statement}</Text>

      <View style={styles.options}>
        {question.options.map((option) => {
          const selected = selectedOption === option.key;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="button"
              onPress={() => onSelect(option.key)}
              style={[
                styles.option,
                {
                  borderColor: selected ? theme.primary : theme.border,
                  backgroundColor: selected ? theme.infoBg : theme.surface,
                },
              ]}
            >
              <Text style={[styles.optionKey, { color: selected ? theme.primary : theme.textMuted }]}>
                {option.key})
              </Text>
              <Text style={[styles.optionText, { color: theme.text }]}>{option.text}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onToggleFlag}
        style={[styles.flagButton, { borderColor: flagged ? theme.warning : theme.border }]}
      >
        <Text style={[styles.flagText, { color: flagged ? theme.warning : theme.textMuted }]}>
          {flagged ? '★ Marcada para revisão' : '☆ Marcar para revisão'}
        </Text>
      </Pressable>
      <Text style={[styles.originNote, { color: theme.textMuted }]}>
        Origem: {question.origin === 'OFFICIAL' ? 'prova oficial 2024–2026' : 'inédita revisada (IA)'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  meta: { fontSize: 12, flex: 1, lineHeight: 17 },
  passageBox: { padding: 12, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed' },
  passageTitle: { fontSize: 12, fontWeight: '700' },
  passageText: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  statement: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  options: { gap: 8 },
  option: { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 10, padding: 12, alignItems: 'flex-start' },
  optionKey: { fontWeight: '700', fontSize: 14 },
  optionText: { flex: 1, fontSize: 14, lineHeight: 20 },
  flagButton: { borderWidth: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  flagText: { fontSize: 13, fontWeight: '600' },
  originNote: { fontSize: 11, textAlign: 'right' },
});
