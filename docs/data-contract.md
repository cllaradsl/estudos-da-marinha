# Contrato do Pacote JSON (`schemaVersion: 1`)

> **Modelo de contrato — NÃO contém questões reais nem fictícias.** Substitua todos os valores entre `<...>` por conteúdo extraído e conferido dos PDFs oficiais 2024–2026. Nunca preencha campos com texto inventado.

O pacote é validado integralmente por Zod (`src/services/ingestion/schemas.ts`) **antes** de qualquer gravação no SQLite. Se qualquer regra falhar, nada é importado.

## Estrutura

```jsonc
{
  "schemaVersion": 1,
  "generatedAt": "<ISO-8601 UTC da geração do pacote>",
  "source": {
    "portalUrl": "https://www.marinha.mil.br/sspm/provasegabaritos/provag_princ",
    "retrievedAt": "<ISO-8601 UTC do download dos PDFs>",
    "notes": "<referência dos arquivos PDF/gabarito utilizados>"
  },
  "exams": [
    {
      "id": "<slug único, ex.: RM2_SUPERIOR_2024_PORTUGUES>",
      "year": 2024,
      "level": "SUPERIOR",
      "title": "<título exato do edital/prova>",
      "edition": "<identificador da edição/turno, único por (year, level, edition)>",
      "sourceUrl": "https://www.marinha.mil.br/sspm/provasegabaritos/provag_princ",
      "pdfUrl": "<URL do PDF oficial, se disponível>",
      "verified": true,
      "downloadedAt": "<ISO-8601 UTC>"
    }
  ],
  "passages": [
    {
      "id": "<slug único do texto base>",
      "examId": "<id de exams>",
      "year": 2024,
      "level": "SUPERIOR",
      "bodyText": "<texto base integral e fiel ao PDF oficial>"
    }
  ],
  "questions": [
    {
      "id": "<slug único, ex.: RM2_SUPERIOR_2024_Q01>",
      "examId": "<obrigatório para OFFICIAL; omitir para AI_GENERATED>",
      "questionNumber": 1,
      "year": 2024,
      "level": "SUPERIOR",
      "passageId": "<opcional; deve existir em passages e pertencer ao mesmo examId>",
      "topic": "<assunto gramatical/textual extraído da questão>",
      "subtopic": "<subtópico>",
      "pattern": "<padrão de cobrança; ex.: CRASE, REGENCIA, INTERPRETACAO_INFERENCIAL>",
      "origin": "OFFICIAL",
      "statement": "<enunciado fiel ao PDF>",
      "options": [
        { "key": "A", "text": "<alternativa A>" },
        { "key": "B", "text": "<alternativa B>" },
        { "key": "C", "text": "<alternativa C>" },
        { "key": "D", "text": "<alternativa D>" },
        { "key": "E", "text": "<alternativa E>" }
      ],
      "correctOption": "<A|B|C|D|E conforme gabarito oficial>",
      "explanation": "<comentário gramatical/textual fundamentado>"
    }
  ],
  "answerKeys": [
    {
      "examId": "<id de exams>",
      "answers": [
        { "number": 1, "option": "<A|B|C|D|E do gabarito oficial>" }
      ]
    }
  ]
}
```

## Regras obrigatórias

| Regra | Motivo |
| :--- | :--- |
| `schemaVersion` exatamente `1` | Evolução controlada do contrato |
| `year` ∈ `{2024, 2025, 2026}` | Recorte estrito da especificação |
| `level` ∈ `{'SUPERIOR','TECNICO'}` | Separação de níveis |
| `verified: true` em toda prova | Proveniência oficial obrigatória |
| `options` exatamente 5 itens, chaves `A,B,C,D,E` em ordem | Padrão SMV |
| `correctOption` presente nas alternativas e igual ao `answerKeys` quando o número coincide | Integridade do gabarito |
| `origin: 'OFFICIAL'` exige `examId` existente, `verified: true`, `approved` ≠ `false` | Impede questão órfã |
| `origin: 'AI_GENERATED'` **não** pode ter `examId`; exige `explanation` ≥ 20 caracteres; se `approved: true`, exige `reviewedBy` e `reviewedAt` | Revisão humana obrigatória antes de entrar no banco |
| IDs únicos em `exams`, `passages` e `questions` | Idempotência |
| `answerKeys` sem números duplicados | Consistência do gabarito |

> Questões inéditas também podem ser inseridas pelo contrato em `src/services/question-gen/contract.ts` (rascunho → `approveDraft` com revisor identificado).

## Validação antes do import

```powershell
npm install
npm run validate:package -- data/packages/RM2_SUPERIOR_2024.json
```

No app, a tela **Importar pacote oficial** refaz a validação Zod e gravam tudo em uma única transação SQLite; o `checksum` do arquivo impede importação duplicada.
