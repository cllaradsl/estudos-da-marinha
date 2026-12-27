import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppNavigation } from '@/app/navigation/useAppNavigation';
import { useSettings } from '@/app/store/settings';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { clamp } from '@/shared/utils/percent';

export function SettingsScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const appNavigation = useAppNavigation();
  const settings = useSettings();

  return (
    <Screen
      title="Ajustes"
      subtitle="Preferências salvas offline no dispositivo"
      headerRight={<Button label="Voltar" variant="ghost" onPress={() => navigation.goBack()} />}
    >
      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Nível do concurso</Text>
        <SegmentedControl
          options={[
            { value: 'SUPERIOR' as const, label: 'Superior' },
            { value: 'TECNICO' as const, label: 'Técnico' },
          ]}
          value={settings.level}
          onChange={settings.setLevel}
        />
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Tempo do simulado (40 questões)</Text>
        <View style={styles.row}>
          {[120, 150, 180].map((minutes) => (
            <Button
              key={minutes}
              label={`${minutes} min`}
              variant={settings.timerMinutes === minutes ? 'primary' : 'secondary'}
              onPress={() => settings.setTimerMinutes(minutes)}
              style={styles.flex}
            />
          ))}
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Limiares de desempenho</Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          Ponto forte: acurácia ≥ {settings.thresholds.strongMin}% · Ponto crítico: &lt;{' '}
          {settings.thresholds.criticalMax}%
        </Text>
        <View style={styles.row}>
          <Button
            label="Forte −5"
            variant="secondary"
            style={styles.flex}
            onPress={() =>
              settings.setThresholds({
                ...settings.thresholds,
                strongMin: clamp(settings.thresholds.strongMin - 5, 60, 95),
              })
            }
          />
          <Button
            label="Forte +5"
            variant="secondary"
            style={styles.flex}
            onPress={() =>
              settings.setThresholds({
                ...settings.thresholds,
                strongMin: clamp(settings.thresholds.strongMin + 5, settings.thresholds.criticalMax + 5, 95),
              })
            }
          />
        </View>
        <View style={styles.row}>
          <Button
            label="Crítico −5"
            variant="secondary"
            style={styles.flex}
            onPress={() =>
              settings.setThresholds({
                ...settings.thresholds,
                criticalMax: clamp(settings.thresholds.criticalMax - 5, 30, settings.thresholds.strongMin - 5),
              })
            }
          />
          <Button
            label="Crítico +5"
            variant="secondary"
            style={styles.flex}
            onPress={() =>
              settings.setThresholds({
                ...settings.thresholds,
                criticalMax: clamp(settings.thresholds.criticalMax + 5, 30, settings.thresholds.strongMin - 5),
              })
            }
          />
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Proporção de inéditas no modo Híbrido</Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          {Math.round(settings.hybridGeneratedRatio * 100)}% de questões inéditas aprovadas (o restante é oficial).
        </Text>
        <View style={styles.row}>
          {[0.2, 0.3, 0.5].map((ratio) => (
            <Button
              key={ratio}
              label={`${Math.round(ratio * 100)}%`}
              variant={settings.hybridGeneratedRatio === ratio ? 'primary' : 'secondary'}
              onPress={() => settings.setHybridGeneratedRatio(ratio)}
              style={styles.flex}
            />
          ))}
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Dados oficiais</Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          Este app não inclui questões, gabaritos ou estatísticas pré-carregadas. Importe pacotes JSON validados a partir dos PDFs oficiais 2024–2026.
        </Text>
        <View style={styles.action}>
          <Button label="Importar pacote" onPress={() => appNavigation.navigate('ImportPackage')} />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  row: { flexDirection: 'row', gap: 8, marginTop: 12 },
  flex: { flex: 1 },
  action: { marginTop: 14 },
});
