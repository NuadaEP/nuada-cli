import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, lerConfig, argumentos, git, gravarJson } from './comum.mjs';
import { avaliar, proporBaseline, renderizarMarkdown, ordenar } from './regras.mjs';

const args = argumentos();
const SAIDA = path.resolve(RAIZ, args.saida || '.quality-report');
const BASE = args.base || process.env.GITHUB_BASE_SHA || 'origin/master';
const ARQ_BASELINE = 'quality/baseline.json';

function erroDeUso(msg) {
  console.error(`quality-gate: ${msg}`);
  process.exit(2);
}

function lerJson(arquivo, nome) {
  try {
    return JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  } catch (e) {
    return erroDeUso(`${nome} inválido ou ausente (${e.message})`);
  }
}

const atual = lerJson(path.join(SAIDA, 'atual.json'), 'atual.json');
const config = lerConfig();

let sha = BASE;
const commitBase = git('rev-parse', '--verify', '--quiet', `${BASE}^{commit}`);
if (commitBase.status === 0) sha = commitBase.stdout.trim();

let baseline = null;
if (commitBase.status === 0 && git('cat-file', '-e', `${sha}:${ARQ_BASELINE}`).status === 0) {
  const r = git('show', `${sha}:${ARQ_BASELINE}`);
  try {
    baseline = JSON.parse(r.stdout);
  } catch (e) {
    erroDeUso(`${ARQ_BASELINE} da base é JSON inválido (${e.message})`);
  }
}

const noDisco = path.join(RAIZ, ARQ_BASELINE);
const baselinePR = fs.existsSync(noDisco) ? lerJson(noDisco, ARQ_BASELINE) : null;
const mudados =
  commitBase.status === 0
    ? git('diff', '--name-only', sha, 'HEAD').stdout.split('\n').filter(Boolean)
    : [];

const resultado = avaliar({
  atual,
  baseline,
  baselinePR,
  tolerancia: config.toleranciaCobertura,
  alterados: mudados,
});
const contexto = {
  base: sha,
  commit: atual.commit,
  runId: args['run-id'] || null,
  runUrl: args['run-url'] || null,
};
const md = renderizarMarkdown({ resultado, atual, baseline, contexto });

fs.mkdirSync(SAIDA, { recursive: true });
fs.writeFileSync(path.join(SAIDA, 'report.md'), md);
gravarJson(path.join(SAIDA, 'report.json'), {
  status: resultado.status,
  regressoes: resultado.regressoes,
  melhorias: resultado.melhorias,
  avisos: resultado.avisos,
  baselineMudou: resultado.baselineMudou,
  tabelas: { baseline, atual },
  contexto,
  erros: atual.erros || {},
  violations: atual.violations?.items ?? [],
});
gravarJson(path.join(SAIDA, 'baseline.proposto.json'), ordenar(proporBaseline(baseline, atual)));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`);

console.log(md);
console.log(`status: ${resultado.status} · regressões: ${resultado.regressoes.length}`);
process.exit(resultado.status === 'falhou' && !args['nao-falhar'] ? 1 : 0);
