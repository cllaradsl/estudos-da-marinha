# Guia de Ingestão e Curadoria (2024–2026)

Este guia descreve o pipeline **fora do app** para popular o banco sem inventar enunciados, gabaritos ou percentuais.

> O portal SSPM/Marinha (`https://www.marinha.mil.br/sspm/provasegabaritos/provag_princ`) pode bloquear clientes automatizados (HTTP 403 observado). Por isso a coleta é manual, pelo navegador, e a conversão é conferida por revisão humana.

## 1. Coleta manual

1. Acesse o portal no navegador e baixe **provas e gabaritos oficiais** de **2024, 2025 e 2026** para **SMV RM2 — Nível Superior** e **Nível Técnico**.
2. Salve os PDFs em uma pasta local (fora do repositório versionado) com convenção estável:
   ```text
   RM2_SUPERIOR_2024_PROVAG_PORTUGUES.pdf
   RM2_SUPERIOR_2024_GABARITO.pdf
   RM2_TECNICO_2024_PROVAG_PORTUGUES.pdf
   RM2_TECNICO_2024_GABARITO.pdf
   ```
3. Registre a URL de origem e a data de obtenção — ambos são campos obrigatórios do pacote.

## 2. Estruturação em JSON

1. Extraia do PDF: texto base (quando houver), enunciado, alternativas A–E, número da questão e gabarito oficial.
2. Classifique `topic`, `subtopic` e `pattern` usando a mesma taxonomia em todo o dataset (ex.: `CRASE`, `REGENCIA`, `CONCORDANCIA`, `PONTUACAO`, `INTERPRETACAO_INFERENCIAL`, `REESCRITA_COESAO`).
3. Monte o arquivo conforme [`docs/data-contract.md`](./data-contract.md) e salve em `data/packages/` (pasta ignorada pelo Git).
4. Valide:
   ```powershell
   npm run validate:package -- data/packages/RM2_SUPERIOR_2024.json
   ```

## 3. Checklist de curadoria (antes de importar)

- [ ] Enunciados e alternativas conferidos caractere por caractere com o PDF oficial.
- [ ] Gabarito confrontado com o PDF de gabarito (não apenas com a chave de outra fonte).
- [ ] Ano ∈ {2024, 2025, 2026} e nível coerentes entre prova, texto base e questões.
- [ ] 5 alternativas A–E em ordem, sem alternativa vazia.
- [ ] Comentário/explicação fundamentado em regra gramatical ou trecho do texto.
- [ ] Se houver questões inéditas (`AI_GENERATED`): justificativa ≥ 20 caracteres, `styleReferenceId` apontando para questão oficial, `approved: true` **apenas** após revisão humana com `reviewedBy` e `reviewedAt`.
- [ ] `npm run validate:package` concluiu sem erros.

## 4. Importação no app

1. Abra o app → **Importar pacote oficial** (acessível pelo banner de status no Início/Análise ou em Ajustes).
2. Selecione o JSON validado. O app valida novamente com Zod e grava em uma transação SQLite.
3. Confira o banner: *"X prova(s) oficial(is) carregada(s) · Y questão(ões) oficial(is)"*.
4. A tela **Análise** libera rankings e percentuais calculados exclusivamente sobre esse dataset. Com o banco vazio, os percentuais permanecem bloqueados.

## 5. Integridade de estatísticas

- Rankings de assunto, subtema e padrão de cobrança são agregados **no SQLite** sobre `questions.origin = 'OFFICIAL' AND approved = 1` juntando `exams.verified = 1`.
- `percent(part, total)` retorna `null` quando `total = 0`; a UI exibe `—` e bloqueia percentuais fictícios.
- Reimportar o mesmo arquivo é ignorado via `import_batches.checksum`.
