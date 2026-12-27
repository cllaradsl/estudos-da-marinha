import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '@/app/theme/ThemeProvider';
import { TabNavigator } from './TabNavigator';
import { MockSetupScreen } from '@/features/mock-exams/MockSetupScreen';
import { MockRunningScreen } from '@/features/mock-exams/MockRunningScreen';
import { MockResultScreen } from '@/features/mock-exams/MockResultScreen';
import { MockReviewScreen } from '@/features/mock-exams/MockReviewScreen';
import { MistakeReviewScreen } from '@/features/analytics/MistakeReviewScreen';
import { ImportPackageScreen } from '@/features/ingestion/ImportPackageScreen';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const theme = useTheme();
  return (
    <NavigationContainer
      theme={{
        dark: theme.mode === 'dark',
        colors: {
          background: theme.bg,
          card: theme.surface,
          text: theme.text,
          border: theme.border,
          primary: theme.primary,
          notification: theme.danger,
        },
        fonts: {
          regular: { fontFamily: 'System', fontWeight: '400' },
          medium: { fontFamily: 'System', fontWeight: '500' },
          bold: { fontFamily: 'System', fontWeight: '700' },
          heavy: { fontFamily: 'System', fontWeight: '800' },
        },
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="Tabs" component={TabNavigator} />
        <Stack.Screen name="MockSetup" component={MockSetupScreen} />
        <Stack.Screen name="MockRunning" component={MockRunningScreen} />
        <Stack.Screen name="MockResult" component={MockResultScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="MockReview" component={MockReviewScreen} />
        <Stack.Screen name="MistakeReview" component={MistakeReviewScreen} />
        <Stack.Screen name="ImportPackage" component={ImportPackageScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
