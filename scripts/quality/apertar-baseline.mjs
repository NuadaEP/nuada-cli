import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, argumentos, gravarJson } from './comum.mjs';
import { baselineFrouxo, ordenar } from './regras.mjs';

const args = argumentos();
const DESTINO = path.join(RAIZ, 'quality', 'baseline.json');
const proposto = path.join(RAIZ, '.quality-report', 'baseline.proposto.json');

if (!fs.existsSync(proposto)) {
  console.error('sem .quality-report/baseline.proposto.json: rode o gate antes');
  process.exit(2);
}

const novo = JSON.parse(fs.readFileSync(proposto, 'utf8'));
const vigente = fs.existsSync(DESTINO) ? JSON.parse(fs.readFileSync(DESTINO, 'utf8')) : null;
const piora = baselineFrouxo(novo, vigente);
if (piora.length && !args['aceitar-piora']) {
  console.error('o baseline novo é mais frouxo que o vigente');
  process.exit(1);
}
gravarJson(DESTINO, ordenar(novo));
console.log(`gravado ${path.relative(RAIZ, DESTINO)}`);
