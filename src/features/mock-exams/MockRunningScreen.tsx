import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import type { StackProps } from '@/app/navigation/types';
import { useAppState } from '@/app/store/appState';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Button } from '@/shared/components/Button';
import { ConfirmModal } from '@/shared/components/ConfirmModal';
import { StackHeader } from '@/shared/components/StackHeader';
import type {
  MockAnswer,
  MockQuestionState,
  MockSession,
  OptionKey,
  Passage,
  Question,
} from '@/shared/types/domain';
import { calculateSessionSummary } from '@/services/calculation/performance';
import { listAnswersBySession, saveAnswer, saveQuestionState } from '@/services/db/repositories/answers';
import { getPassageById } from '@/services/db/repositories/passages';
import { getQuestionsByIds } from '@/services/db/repositories/questions';
import { applyAnswersToReviews } from '@/services/db/repositories/reviews';
import { finishSession, getSessionById } from '@/services/db/repositories/sessions';
import { applySessionToTopicStats } from '@/services/db/repositories/topicStats';
import { runInTransaction } from '@/services/db/transaction';
import { nowISO } from '@/services/db/helpers';
import { QuestionCard } from './components/QuestionCard';
import { QuestionNavigator } from './components/QuestionNavigator';
import { TimerBar } from './components/TimerBar';
import { useAutosave } from './hooks/useAutosave';
import { useMockTimer } from './hooks/useMockTimer';

export function MockRunningScreen({ route }: StackProps<'MockRunning'>) {
  const { sessionId } = route.params;
  const theme = useTheme();
  const navigation = useAppNavigation();
  const bumpDatasetVersion = useAppState((state) => state.bumpDatasetVersion);

  const [session, setSession] = useState<MockSession | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [passages, setPassages] = useState<Record<string, Passage>>({});
  const [answers, setAnswers] = useState<MockAnswer[]>([]);
  const [states, setStates] = useState<MockQuestionState[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  const submittingRef = useRef(false);
  const openedAtRef = useRef(Date.now());
  const { schedule: scheduleState, flush: flushState } = useAutosave<MockQuestionState>((state) =>
    saveQuestionState(state),
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      getSessionById(sessionId),
      listAnswersBySession(sessionId),
    ]).then(async ([loadedSession, loadedAnswers]) => {
      if (!active) return;
      if (!loadedSession) {
        setLoading(false);
        return;
      }
      if (loadedSession.status === 'SUBMITTED') {
        navigation.replace('MockResult', { sessionId });
        return;
      }
      const loadedQuestions = await getQuestionsByIds(loadedSession.questionIds);
      const passageIds = [...new Set(loadedQuestions.map((q) => q.passageId).filter((id): id is string => Boolean(id)))];
      const loadedPassages = await Promise.all(passageIds.map((id) => getPassageById(id)));
      const passageMap: Record<string, Passage> = {};
      loadedPassages.forEach((passage) => {
        if (passage) passageMap[passage.id] = passage;
      });
      if (!active) return;
      setSession(loadedSession);
      setQuestions(loadedQuestions);
      setPassages(passageMap);
      setAnswers(loadedAnswers);
      setStates(
        loadedSession.questionIds.map((id) => ({
          sessionId,
          questionId: id,
          visited: loadedAnswers.some((a) => a.questionId === id),
          flaggedReview: false,
        })),
      );
      setLoading(false);
      openedAtRef.current = Date.now();
    });
    return () => {
      active = false;
    };
  }, [sessionId, navigation]);

  const submit = useCallback(async () => {
    if (submittingRef.current || !session) return;
    submittingRef.current = true;
    try {
      await flushState();
      const freshAnswers = await listAnswersBySession(session.id);
      const freshQuestions = await getQuestionsByIds(session.questionIds);
      const questionMap = new Map(freshQuestions.map((q) => [q.id, q]));
      const contexts = freshAnswers
        .map((answer) => {
          const question = questionMap.get(answer.questionId);
          return question ? { answer, question } : null;
        })
        .filter((ctx): ctx is NonNullable<typeof ctx> => ctx !== null);
      const summary = calculateSessionSummary(session, contexts);
      const finishedAt = nowISO();
      const durationSec = Math.max(
        0,
        Math.min(
          session.timerLimitSec,
          Math.floor((new Date(finishedAt).getTime() - new Date(session.startedAt).getTime()) / 1000),
        ),
      );

      await runInTransaction(async (db) => {
        await finishSession(
          {
            id: session.id,
            finishedAt,
            durationSec,
            score: summary.score,
            scorePct: summary.scorePct ?? 0,
          },
          db,
        );
        await applySessionToTopicStats(session.id, db);
        await applyAnswersToReviews(session.id, db);
      });
      bumpDatasetVersion();
      navigation.replace('MockResult', { sessionId: session.id });
    } finally {
      submittingRef.current = false;
    }
  }, [session, flushState, bumpDatasetVersion, navigation]);

  const remainingSec = useMockTimer(session, () => {
    void submit();
  });

  function markVisited(questionId: string) {
    const currentState = states.find((s) => s.questionId === questionId);
    const next: MockQuestionState = {
      sessionId,
      questionId,
      visited: true,
      flaggedReview: currentState?.flaggedReview ?? false,
    };
    scheduleState(next);
    setStates((current) => current.map((s) => (s.questionId === questionId ? next : s)));
  }

  function goToIndex(index: number) {
    if (index < 0 || index >= questions.length) return;
    setCurrentIndex(index);
    openedAtRef.current = Date.now();
    const current = questions[index];
    if (current) markVisited(current.id);
  }

  async function handleSelect(option: OptionKey) {
    const question = questions[currentIndex];
    if (!question || !session) return;
    const timeSpentSec = Math.min(
      session.timerLimitSec,
      Math.max(1, Math.round((Date.now() - openedAtRef.current) / 1000)),
    );
    const answer: MockAnswer = {
      sessionId,
      questionId: question.id,
      selectedOption: option,
      isCorrect: option === question.correctOption,
      answeredAt: nowISO(),
      timeSpentSec,
    };
    await saveAnswer(answer);
    setAnswers((current) => {
      const without = current.filter((a) => a.questionId !== question.id);
      return [...without, answer];
    });
    markVisited(question.id);
    openedAtRef.current = Date.now();
  }

  function handleToggleFlag() {
    const question = questions[currentIndex];
    if (!question) return;
    const existing = states.find((s) => s.questionId === question.id) ?? {
      sessionId,
      questionId: question.id,
      visited: true,
      flaggedReview: false,
    };
    const next: MockQuestionState = { ...existing, flaggedReview: !existing.flaggedReview };
    scheduleState(next);
    setStates((current) => current.map((s) => (s.questionId === question.id ? next : s)));
  }

  if (loading || !session) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Text style={[styles.loading, { color: theme.textMuted }]}>Carregando caderno…</Text>
      </View>
    );
  }

  const question = questions[currentIndex];
  const answer = answers.find((a) => a.questionId === question?.id);
  const state = states.find((s) => s.questionId === question?.id);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <StackHeader
        title="Simulado em andamento"
        subtitle={`${session.mode} · Nível ${session.level}`}
        right={<Button label="Enviar" variant="primary" onPress={() => setConfirmVisible(true)} />}
      />
      <TimerBar remainingSec={remainingSec} answered={answers.length} total={session.totalQuestions} />
      <ScrollView contentContainerStyle={styles.content}>
        {question ? (
          <QuestionCard
            question={question}
            passage={question.passageId ? passages[question.passageId] : null}
            index={currentIndex}
            total={questions.length}
            selectedOption={answer?.selectedOption ?? null}
            flagged={state?.flaggedReview ?? false}
            onSelect={(option) => void handleSelect(option)}
            onToggleFlag={handleToggleFlag}
          />
        ) : (
          <Text style={[styles.loading, { color: theme.textMuted }]}>Questão indisponível.</Text>
        )}
        <View style={styles.nav}>
          <Button
            label="← Anterior"
            variant="secondary"
            disabled={currentIndex === 0}
            onPress={() => goToIndex(currentIndex - 1)}
            style={styles.navButton}
          />
          <Button
            label="Próxima →"
            variant="secondary"
            disabled={currentIndex >= questions.length - 1}
            onPress={() => goToIndex(currentIndex + 1)}
            style={styles.navButton}
          />
        </View>
        <QuestionNavigator
          questionIds={session.questionIds}
          currentIndex={currentIndex}
          answers={answers}
          states={states}
          onPressIndex={goToIndex}
        />
        <Text style={[styles.note, { color: theme.textMuted }]}>
          Respostas salvas automaticamente no dispositivo. O envio encerra o simulado e libera o gabarito comentado.
        </Text>
      </ScrollView>

      <ConfirmModal
        visible={confirmVisible}
        title="Enviar simulado?"
        message={`Você respondeu ${answers.length} de ${session.totalQuestions} questões. Após o envio não será possível alterar as respostas.`}
        confirmLabel="Confirmar envio"
        onCancel={() => setConfirmVisible(false)}
        onConfirm={() => {
          setConfirmVisible(false);
          void submit();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loading: { fontSize: 14, fontStyle: 'italic' },
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  nav: { flexDirection: 'row', gap: 10 },
  navButton: { flex: 1 },
  note: { fontSize: 11, lineHeight: 16, textAlign: 'center' },
});
