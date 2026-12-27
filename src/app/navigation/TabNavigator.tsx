import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '@/app/theme/ThemeProvider';
import { DashboardScreen } from '@/features/dashboard/DashboardScreen';
import { ExamAnalysisScreen } from '@/features/exam-analysis/ExamAnalysisScreen';
import { MockSetupScreen } from '@/features/mock-exams/MockSetupScreen';
import { StudyPlanScreen } from '@/features/study-plan/StudyPlanScreen';
import { PerformanceScreen } from '@/features/analytics/PerformanceScreen';
import type { TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

const ICONS: Record<keyof TabParamList, string> = {
  Dashboard: '◈',
  Analise: '▤',
  Simulado: '✎',
  Rotina: '▦',
  Desempenho: '◢',
};

export function TabNavigator() {
  const theme = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
        tabBarIcon: ({ color, focused }) => (
          <Text style={{ color, fontSize: focused ? 20 : 17 }}>{ICONS[route.name]}</Text>
        ),
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', paddingBottom: 4 },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Início' }} />
      <Tab.Screen name="Analise" component={ExamAnalysisScreen} options={{ title: 'Análise' }} />
      <Tab.Screen name="Simulado" component={MockSetupScreen} options={{ title: 'Simulado' }} />
      <Tab.Screen name="Rotina" component={StudyPlanScreen} options={{ title: 'Rotina' }} />
      <Tab.Screen name="Desempenho" component={PerformanceScreen} options={{ title: 'Desempenho' }} />
    </Tab.Navigator>
  );
}
