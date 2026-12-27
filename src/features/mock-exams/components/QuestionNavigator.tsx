import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/app/theme/ThemeProvider';
import type { MockAnswer, MockQuestionState } from '@/shared/types/domain';

interface QuestionNavigatorProps {
  questionIds: string[];
  currentIndex: number;
  answers: MockAnswer[];
  states: MockQuestionState[];
  onPressIndex: (index: number) => void;
}

export function QuestionNavigator({
  questionIds,
  currentIndex,
  answers,
  states,
  onPressIndex,
}: QuestionNavigatorProps) {
  const theme = useTheme();
  const answered = new Set(answers.map((a) => a.questionId));
  const stateById = new Map(states.map((state) => [state.questionId, state]));

  return (
    <View>
      <Text style={[styles.legend, { color: theme.textMuted }]}>
        Respondida ● · Em dúvida ★ · Não vista ○
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {questionIds.map((id, index) => {
          const isAnswered = answered.has(id);
          const flagged = stateById.get(id)?.flaggedReview ?? false;
          const visited = stateById.get(id)?.visited ?? false;
          const active = index === currentIndex;
          const background = active
            ? theme.primary
            : flagged
              ? theme.warningBg
              : isAnswered
                ? theme.successBg
                : theme.surface;
          const color = active
            ? theme.primaryText
            : flagged
              ? theme.warning
              : isAnswered
                ? theme.success
                : theme.textMuted;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={`Questão ${index + 1}`}
              onPress={() => onPressIndex(index)}
              style={[styles.item, { backgroundColor: background, borderColor: color }]}
            >
              <Text style={[styles.number, { color }]}>
                {flagged ? `${index + 1}★` : !visited && !isAnswered ? `${index + 1}○` : index + 1}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { fontSize: 11, marginBottom: 6 },
  row: { gap: 6, paddingBottom: 4 },
  item: { width: 42, height: 42, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 12, fontWeight: '700' },
});
