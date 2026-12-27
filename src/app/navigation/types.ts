import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';

export type TabParamList = {
  Dashboard: undefined;
  Analise: undefined;
  Simulado: undefined;
  Rotina: undefined;
  Desempenho: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  MockSetup: undefined;
  MockRunning: { sessionId: string };
  MockResult: { sessionId: string };
  MockReview: { sessionId: string };
  MistakeReview: undefined;
  ImportPackage: undefined;
  Settings: undefined;
};

export type TabProps<K extends keyof TabParamList> = BottomTabScreenProps<TabParamList, K>;
export type StackProps<K extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  K
>;
