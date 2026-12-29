import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, argumentos } from './comum.mjs';

const args = argumentos();
const coverageDir = path.join(RAIZ, 'coverage');
const summary = path.join(coverageDir, 'coverage-summary.json');
const xml = path.join(coverageDir, 'cobertura-coverage.xml');

if (!fs.existsSync(summary) && !fs.existsSync(xml)) {
  console.log('sem relatório de cobertura em coverage/');
  process.exit(args['so-relatorio'] ? 0 : 1);
}

console.log('cobertura disponível em coverage/');
