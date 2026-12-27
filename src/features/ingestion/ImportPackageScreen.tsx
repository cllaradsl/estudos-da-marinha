import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppState } from '@/app/store/appState';
import { useTheme } from '@/app/theme/ThemeProvider';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import { useNavigation } from '@react-navigation/native';
import { pickExamPackage } from '@/services/ingestion/fileImport';
import { importExamPackage, type ImportResult } from '@/services/ingestion/importPackage';

export function ImportPackageScreen() {
  const theme = useTheme();
  const bumpDatasetVersion = useAppState((state) => state.bumpDatasetVersion);
  const navigation = useNavigation();
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleImport() {
    setBusy(true);
    setResult(null);
    try {
      const picked = await pickExamPackage();
      if (!picked) return;
      const outcome = await importExamPackage(picked.rawText, { filename: picked.filename });
      setResult(outcome);
      if (outcome.status === 'IMPORTED') bumpDatasetVersion();
    } catch (error) {
      setResult({
        status: 'INVALID',
        issues: [{ path: '<arquivo>', message: error instanceof Error ? error.message : 'Falha ao ler arquivo' }],
        message: 'Não foi possível ler o arquivo selecionado.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Screen
        title="Importar pacote oficial"
        subtitle="Dados oficiais verificados · validação Zod"
        headerRight={<Button label="Voltar" variant="ghost" onPress={() => navigation.goBack()} />}
      >
        <Card>
          <Text style={[styles.title, { color: theme.text }]}>Como importar</Text>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            1. Baixe os PDFs oficiais e gabaritos no portal SSPM/Marinha (2024, 2025, 2026).{'\n'}
            2. Estruture os dados no formato descrito em docs/data-contract.md e docs/ingestion-guide.md.{'\n'}
            3. Valide o JSON localmente com: npm run validate:package -- caminho/arquivo.json{'\n'}
            4. Selecione o arquivo abaixo. O app valida novamente antes de gravar no banco offline.
          </Text>
          <View style={styles.action}>
            <Button
              label={busy ? 'Validando e importando…' : 'Selecionar arquivo JSON'}
              disabled={busy}
              onPress={() => void handleImport()}
            />
          </View>
        </Card>

        {result ? (
          <Card>
            <View style={styles.row}>
              <Text style={[styles.title, { color: theme.text, flex: 1 }]}>Resultado</Text>
              <Badge
                tone={result.status === 'IMPORTED' ? 'success' : result.status === 'ALREADY_IMPORTED' ? 'info' : 'danger'}
              />
            </View>
            <Text style={[styles.body, { color: theme.text }]}>{result.message}</Text>
            {result.status === 'INVALID' ? (
              <View style={styles.issues}>
                {result.issues.slice(0, 12).map((issue, index) => (
                  <Text key={`${issue.path}-${index}`} style={[styles.issue, { color: theme.danger }]}>
                    • {issue.path}: {issue.message}
                  </Text>
                ))}
                {result.issues.length > 12 ? (
                  <Text style={[styles.issue, { color: theme.danger }]}>
                    … e mais {result.issues.length - 12} erro(s).
                  </Text>
                ) : null}
              </View>
            ) : (
              <Text style={[styles.body, { color: theme.textMuted }]}>
                Provas: {result.examsCount} · Questões: {result.questionsCount} · Checksum: {result.checksum}
              </Text>
            )}
          </Card>
        ) : null}

        <Card>
          <Text style={[styles.title, { color: theme.text }]}>Regras de integridade</Text>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            • Somente provas marcadas como verified = true e anos 2024–2026.{'\n'}
            • Questões oficiais exigem examId, 5 alternativas A–E e concordância com o gabarito.{'\n'}
            • Questões inéditas (AI_GENERATED) só entram no banco após revisão humana registrada.{'\n'}
            • Reimportar o mesmo arquivo é ignorado por checksum (idempotência).
          </Text>
        </Card>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 13, lineHeight: 20, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { marginTop: 14 },
  issues: { marginTop: 10, gap: 4 },
  issue: { fontSize: 12, lineHeight: 17 },
});
