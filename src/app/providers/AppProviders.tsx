import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initializeDatabase } from '@/app/bootstrap/initDb';
import { ThemeProvider, useTheme } from '@/app/theme/ThemeProvider';

function BootGate({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const [state, setState] = useState<{ ready: boolean; error: string | null }>({
    ready: false,
    error: null,
  });

  useEffect(() => {
    let active = true;
    initializeDatabase().then((result) => {
      if (!active) return;
      setState(result.ok ? { ready: true, error: null } : { ready: false, error: result.message });
    });
    return () => {
      active = false;
    };
  }, []);

  if (state.error) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Text style={[styles.title, { color: theme.text }]}>Não foi possível abrir o banco local</Text>
        <Text style={[styles.message, { color: theme.textMuted }]}>{state.error}</Text>
      </View>
    );
  }

  if (!state.ready) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.message, { color: theme.textMuted }]}>Preparando Estudos da Marinha…</Text>
      </View>
    );
  }

  return <>{children}</>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar />
        <BootGate>{children}</BootGate>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  message: { fontSize: 14, textAlign: 'center' },
});
