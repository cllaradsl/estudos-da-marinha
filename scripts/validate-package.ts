import fs from 'node:fs';
import path from 'node:path';
import { parseAndValidateExamPackage } from '../src/services/ingestion/validatePackage';

const filePath = process.argv[2];

if (!filePath) {
  console.error('Uso: npm run validate:package -- <caminho/do/pacote.json>');
  process.exit(1);
}

const absolute = path.resolve(filePath);
if (!fs.existsSync(absolute)) {
  console.error(`Arquivo não encontrado: ${absolute}`);
  process.exit(1);
}

const raw = fs.readFileSync(absolute, 'utf8');
const result = parseAndValidateExamPackage(raw);

if (!result.ok) {
  console.error(`Pacote INVÁLIDO (${result.issues.length} erro(s)):`);
  for (const issue of result.issues.slice(0, 50)) {
    console.error(`  - ${issue.path}: ${issue.message}`);
  }
  if (result.issues.length > 50) {
    console.error(`  ... e mais ${result.issues.length - 50} erro(s).`);
  }
  process.exit(1);
}

const { stats } = result.data;
console.log('Pacote VÁLIDO.');
console.log(`  Provas oficiais: ${stats.examsCount} (${stats.years.join(', ')} | ${stats.levels.join(', ')})`);
console.log(`  Textos base:     ${stats.passagesCount}`);
console.log(`  Questões:        ${stats.questionsCount} (oficiais: ${stats.officialCount}, inéditas: ${stats.generatedCount})`);
