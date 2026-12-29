import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  r2,
  avaliar,
  proporBaseline,
  baselineFrouxo,
  renderizarMarkdown,
  MARCADOR,
} from './regras.mjs';

const AUDIT_LIMPO = { critical: 0, high: 0, moderate: 0, low: 0, achados: [] };
const base = () => ({
  coverage: { lines: 60, statements: 60, functions: 50, branches: 40 },
  duplication: { percentage: 1.5, fragments: 10 },
  violations: { total: 5, porArquivo: { 'a.ts': { complexity: 3 }, 'b.ts': { 'no-empty': 2 } } },
  oversized: {
    limites: { default: { limiteLinhas: 500, limiteBytes: 25000 } },
    arquivos: { 'grande.ts': { lines: 600, bytes: 20000 } },
  },
});
const atualDe = (b, extra = {}) => ({ ...structuredClone(b), audit: AUDIT_LIMPO, erros: {}, ...extra });
const tipos = (r) => r.regressoes.map((x) => `${x.tipo}:${x.metrica}`);

test('arredonda com 2 casas', () => {
  assert.equal(r2(1.005), 1.01);
  assert.equal(r2(59.999), 60);
});

test('igual ao baseline: passou, sem regressão', () => {
  const r = avaliar({ atual: atualDe(base()), baseline: base(), tolerancia: 0.25 });
  assert.equal(r.status, 'passou');
  assert.deepEqual(r.regressoes, []);
});

test('sem baseline: bootstrap', () => {
  const r = avaliar({ atual: atualDe(base()) });
  assert.equal(r.status, 'bootstrap');
  assert.deepEqual(r.regressoes, []);
});

test('cobertura: queda dentro da tolerância passa; além dela reprova', () => {
  const dentro = atualDe(base());
  dentro.coverage.lines = 59.8;
  assert.equal(avaliar({ atual: dentro, baseline: base(), tolerancia: 0.25 }).status, 'passou');
  const fora = atualDe(base());
  fora.coverage.branches = 39.7;
  assert.deepEqual(tipos(avaliar({ atual: fora, baseline: base(), tolerancia: 0.25 })), [
    'cobertura:branches',
  ]);
});

test('duplicação, violações e arquivos grandes não podem piorar', () => {
  const dup = atualDe(base());
  dup.duplication.percentage = 1.6;
  assert.deepEqual(tipos(avaliar({ atual: dup, baseline: base() })), ['duplicacao:percentage']);
  const viol = atualDe(base());
  viol.violations.total = 6;
  assert.ok(tipos(avaliar({ atual: viol, baseline: base() })).includes('violacao:total'));
  const grande = atualDe(base());
  grande.oversized.arquivos['grande.ts'].bytes = 20001;
  assert.deepEqual(tipos(avaliar({ atual: grande, baseline: base() })), ['arquivo-grande:cresceu']);
});

test('audit crítico reprova; alta é aviso', () => {
  const critica = avaliar({
    atual: atualDe(base(), { audit: { ...AUDIT_LIMPO, critical: 1 } }),
    baseline: base(),
  });
  assert.deepEqual(tipos(critica), ['audit-critico:critical']);
  const alta = avaliar({
    atual: atualDe(base(), { audit: { ...AUDIT_LIMPO, high: 2 } }),
    baseline: base(),
  });
  assert.equal(alta.status, 'passou');
  assert.ok(alta.avisos.some((a) => a.tipo === 'audit-alto'));
});

test('baseline do PR que afrouxa reprova', () => {
  const frouxo = base();
  frouxo.coverage.lines = 59.9;
  const r = avaliar({
    atual: atualDe(base()),
    baseline: base(),
    baselinePR: frouxo,
    tolerancia: 0.25,
  });
  assert.deepEqual(tipos(r), ['baseline-frouxo:lines']);
  assert.equal(baselineFrouxo({ ...base(), duplication: null }, base())[0].metrica, 'bloco-removido');
});

test('baseline proposto nunca fica mais frouxo', () => {
  const a = atualDe(base());
  a.coverage.lines = 62;
  const p = proporBaseline(base(), a);
  assert.equal(p.coverage.lines, 62);
  assert.deepEqual(baselineFrouxo(p, base()), []);
});

test('comentário começa com o marcador único', () => {
  const atual = atualDe(base());
  atual.coverage.lines = 50;
  const resultado = avaliar({ atual, baseline: base(), tolerancia: 0.25 });
  const md = renderizarMarkdown({ resultado, atual, baseline: base(), contexto: { base: 'abc' } });
  assert.equal(md.split('\n')[0], MARCADOR);
  assert.match(md, /Quality gate: FALHOU/);
});
