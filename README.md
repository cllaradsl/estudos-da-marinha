# Estudos da Marinha — SMV RM2 (Android / React Native)

App offline-first para preparação do concurso **SMV RM2 — Marinha do Brasil** (níveis **Superior** e **Técnico**), com foco em **40 questões de Língua Portuguesa**, recorte de provas oficiais **2024–2026**, simulados híbridos, análise de incidência, rotina adaptativa e diagnóstico de desempenho.

> **Integridade de dados:** o repositório **não contém questões, gabaritos ou estatísticas pré-carregadas**. O banco inicia vazio e os percentuais só são calculados após a importação de pacotes JSON validados a partir dos PDFs oficiais do portal SSPM/Marinha. Questões inéditas (`AI_GENERATED`) exigem justificativa e revisão humana antes da aprovação.

## Stack

- Expo SDK 52 (CNG / Development Build) + React Native 0.76 + TypeScript strict
- React Navigation (`NativeStack` + `BottomTabs`)
- `expo-sqlite` (WAL + foreign keys) + Zod (contrato de ingestão) + `expo-document-picker` / `expo-file-system`
- Zustand persistido em `react-native-mmkv`
- `react-native-svg` (gráfico de evolução), StyleSheet modular + tokens claro/escuro
- Vitest para testes dos serviços puros

## Telas

1. **Dashboard** — status do dataset, acesso rápido ao simulado de 40 questões, rotina do dia, último desempenho.
2. **Análise 2024–2026** — filtros por nível/ano/assunto, ranking de assuntos, subtemas e padrão de cobrança; estado vazio honesto com percentuais bloqueados.
3. **Simulado** — modos `OFICIAL`, `HIBRIDO` e `FOCO_EM_FALHAS`; timer configurável, autosave, navegador (respondidas / em dúvida / não vistas), badges `OFICIAL` vs `INÉDITA / IA`, gabarito comentado.
4. **Desempenho** — nota 0–40, tempo médio, split por origem, mapa de calor por assunto (forte ≥ 75%, crítico < 60%, configuráveis), evolução, histórico e CTA *"Gerar revisão das minhas falhas"*.
5. **Rotina de estudos** — cronograma semanal recalculado por incidência (2024–2026), taxa de erro do usuário, revisão espaçada e disponibilidade diária.
6. **Importar pacote oficial** e **Ajustes**.

## Estrutura

```text
src/
├── app/            # bootstrap, providers, navegação, tema, stores (MMKV/Zustand)
├── features/       # dashboard, exam-analysis, study-plan, mock-exams, analytics, ingestion, settings
├── services/
│   ├── db/         # client, migrations/001_initial, helpers, transaction, repositories
│   ├── ingestion/  # schemas Zod, validação, importação transacional, leitura de arquivo
│   ├── question-gen/# contrato de rascunhos inéditos + aprovação humana
│   └── calculation/# funções puras: incidência, desempenho, montagem, rotina, revisão espaçada
└── shared/         # components, constants, types, utils, hooks
scripts/            # validate-package.ts (CLI de validação)
docs/               # data-contract.md, ingestion-guide.md, PUBLICACAO.md
```

## Começar

Requisitos: **Node.js 20 LTS**, JDK 17 e Android SDK 34+ (ou conta Expo para EAS Build).

```powershell
npm install
npm run typecheck
npm test
npm run start          # Expo Dev Client
npm run android        # build/run local Android
npm run build:preview  # APK via EAS Build
```

## Importar dados oficiais

1. Siga [`docs/ingestion-guide.md`](./docs/ingestion-guide.md) para baixar PDFs/gabaritos 2024–2026 e montar o JSON no formato de [`docs/data-contract.md`](./docs/data-contract.md).
2. Valide antes: `npm run validate:package -- data/packages/<arquivo>.json`.
3. No app, abra **Importar pacote oficial** e selecione o arquivo. A importação é validada por Zod e gravada em transação SQLite, com idempotência por checksum.

## Publicação

Consulte [`docs/PUBLICACAO.md`](./docs/PUBLICACAO.md) para subir este projeto para `https://github.com/cllaradsl/estudos-da-marinha`.
