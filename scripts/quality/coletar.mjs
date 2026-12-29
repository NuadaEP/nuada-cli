import fs from 'node:fs';
import path from 'node:path';
import {
  RAIZ,
  lerConfig,
  argumentos,
  rodar,
  git,
  arquivosVersionados,
  filtrar,
  areaDe,
  gravarJson,
} from './comum.mjs';

const args = argumentos();
const SAIDA = path.resolve(RAIZ, args.saida || '.quality-report');
const config = lerConfig();
const erros = {};

async function medir(bloco, fn) {
  try {
    const v = await fn();
    console.log(`ok    ${bloco}`);
    return v;
  } catch (e) {
    erros[bloco] = String(e.message || e).slice(0, 2000);
    console.log(`FALHA ${bloco}: ${erros[bloco].split('\n')[0]}`);
    return null;
  }
}

function lerResumo(arq) {
  const t = JSON.parse(fs.readFileSync(arq, 'utf8')).total;
  const out = {};
  for (const m of ['lines', 'statements', 'functions', 'branches']) {
    const total = t?.[m]?.total ?? 0;
    const pct = t?.[m]?.pct;
    if (typeof pct !== 'number') {
      if (total === 0) {
        out[m] = { pct: 100, covered: 0, total: 0 };
        continue;
      }
      throw new Error(`${arq} sem total.${m}.pct`);
    }
    out[m] = { pct, covered: t[m].covered ?? 0, total };
  }
  return out;
}

function mesclarResumos(arquivos) {
  const acc = {
    lines: { covered: 0, total: 0 },
    statements: { covered: 0, total: 0 },
    functions: { covered: 0, total: 0 },
    branches: { covered: 0, total: 0 },
  };
  for (const arq of arquivos) {
    const resumo = lerResumo(arq);
    for (const m of Object.keys(acc)) {
      acc[m].covered += resumo[m].covered;
      acc[m].total += resumo[m].total;
    }
  }
  const out = {};
  for (const m of Object.keys(acc)) {
    out[m] = acc[m].total === 0 ? 0 : (acc[m].covered / acc[m].total) * 100;
  }
  return out;
}

function encontrarResumos(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) encontrarResumos(full, acc);
    else if (entry.name === 'coverage-summary.json') acc.push(full);
  }
  return acc;
}

function cobertura() {
  const candidatos = [args.cobertura, 'coverage/coverage-summary.json'].filter(Boolean);
  for (const relativo of candidatos) {
    const arq = path.resolve(RAIZ, relativo);
    if (fs.existsSync(arq) && arq.endsWith('.json')) {
      const resumo = lerResumo(arq);
      return Object.fromEntries(Object.entries(resumo).map(([k, v]) => [k, v.pct]));
    }
  }

  const xml = path.resolve(RAIZ, 'coverage/cobertura-coverage.xml');
  if (fs.existsSync(xml)) {
    const texto = fs.readFileSync(xml, 'utf8');
    const line = texto.match(/line-rate="([0-9.]+)"/);
    const branch = texto.match(/branch-rate="([0-9.]+)"/);
    if (!line) throw new Error('cobertura xml sem line-rate');
    const lines = Number(line[1]) * 100;
    const branches = branch ? Number(branch[1]) * 100 : lines;
    return { lines, statements: lines, functions: lines, branches };
  }

  const resumos = [
    ...encontrarResumos(path.join(RAIZ, 'coverage-artifacts')),
    ...encontrarResumos(RAIZ).filter((f) => !f.includes(`${path.sep}node_modules${path.sep}`)),
  ];
  const unicos = [...new Set(resumos)];
  if (unicos.length) return mesclarResumos(unicos);

  throw new Error('sem coverage/coverage-summary.json nem cobertura xml');
}

function duplicacao(arquivos) {
  const janela = config.duplicacao?.linhasMinimas ?? 6;
  const vistos = new Map();
  let duplicated = 0;
  let total = 0;
  let fragments = 0;

  for (const arquivo of arquivos) {
    const linhas = fs
      .readFileSync(path.join(RAIZ, arquivo), 'utf8')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('//') && !l.startsWith('*'));
    total += linhas.length;
    for (let i = 0; i <= linhas.length - janela; i += 1) {
      const chave = linhas.slice(i, i + janela).join('\n');
      const atual = vistos.get(chave) || 0;
      vistos.set(chave, atual + 1);
      if (atual === 1) {
        fragments += 1;
        duplicated += janela;
      } else if (atual > 1) {
        duplicated += 1;
      }
    }
  }

  const percentage = total === 0 ? 0 : (duplicated / total) * 100;
  return { percentage, fragments };
}

function parseLintViolations(texto) {
  const porArquivo = {};
  const items = [];
  let currentFile = 'unknown';

  for (const raw of texto.split('\n')) {
    const line = raw.replace(/\r$/, '');
    const trimmed = line.trim();
    if (!trimmed) continue;

    const tsc = trimmed.match(/^(.+?)\((\d+),(\d+)\):\s+error\s+(TS\d+):\s+(.+)$/);
    if (tsc) {
      const file = tsc[1].split(path.sep).join('/');
      const rule = tsc[4];
      porArquivo[file] ||= {};
      porArquivo[file][rule] = (porArquivo[file][rule] || 0) + 1;
      items.push({ file, rule, fix: tsc[5] });
      continue;
    }

    if (
      !/^\s/.test(line) &&
      !trimmed.startsWith('✖') &&
      (trimmed.includes('/') || /\.(ts|tsx|mjs|cjs|js)$/.test(trimmed))
    ) {
      currentFile = path.relative(RAIZ, trimmed).split(path.sep).join('/');
      continue;
    }

    const eslint = line.match(/^\s*(\d+):(\d+)\s+(error|warning)\s+(.+?)\s+(\S+)\s*$/);
    if (eslint) {
      const rule = eslint[5];
      porArquivo[currentFile] ||= {};
      porArquivo[currentFile][rule] = (porArquivo[currentFile][rule] || 0) + 1;
      items.push({ file: currentFile, rule, fix: eslint[4].trim() });
    }
  }

  return { porArquivo, items };
}

function violacoes() {
  const r = rodar('pnpm', ['lint']);
  const texto = `${r.stdout}\n${r.stderr}`;
  const parsed = parseLintViolations(texto);
  const matches = [...texto.matchAll(/^\s*(\d+):(\d+)\s+(error|warning)\s+/gm)];
  const tscMatches = [...texto.matchAll(/error TS\d+:/g)];
  const counted = Math.max(matches.length, tscMatches.length, parsed.items.length);
  return {
    total: r.status === 0 ? 0 : Math.max(counted, 1),
    porArquivo: parsed.porArquivo,
    items: parsed.items,
    lintStatus: r.status,
  };
}

function grandes(arquivos) {
  const limites = {};
  for (const a of config.areas) {
    limites[a.nome] = { limiteLinhas: a.limiteLinhas, limiteBytes: a.limiteBytes };
  }
  const out = {};
  for (const f of arquivos) {
    const buf = fs.readFileSync(path.join(RAIZ, f));
    const txt = buf.toString('utf8');
    const lines = txt.length ? txt.split('\n').length - (txt.endsWith('\n') ? 1 : 0) : 0;
    const area = areaDe(f, config.areas);
    if (!area) continue;
    if (lines > area.limiteLinhas || buf.length > area.limiteBytes) {
      out[f] = { lines, bytes: buf.length };
    }
  }
  return { limites, arquivos: out };
}

function audit() {
  const r = rodar('pnpm', ['audit', '--json']);
  let j;
  try {
    j = JSON.parse(r.stdout);
  } catch {
    throw new Error(`pnpm audit não devolveu JSON (saída ${r.status}): ${(r.stderr || r.stdout).slice(-500)}`);
  }
  fs.mkdirSync(SAIDA, { recursive: true });
  fs.writeFileSync(path.join(SAIDA, 'audit.json'), JSON.stringify(j));
  const v = j.metadata?.vulnerabilities;
  if (!v) throw new Error('pnpm audit sem metadata.vulnerabilities');
  return {
    critical: v.critical || 0,
    high: v.high || 0,
    moderate: v.moderate || 0,
    low: v.low || 0,
    achados: [],
  };
}

const versionados = arquivosVersionados();
const arquivos = filtrar(versionados, config.medir);
console.log(`medindo ${arquivos.length} arquivos`);
const atual = {
  versao: 1,
  em: new Date().toISOString(),
  commit: git('rev-parse', 'HEAD').stdout.trim(),
  arquivosMedidos: arquivos.length,
  coverage: await medir('coverage', cobertura),
  duplication: await medir('duplication', () => duplicacao(arquivos)),
  violations: await medir('violations', violacoes),
  oversized: await medir('oversized', () => grandes(arquivos)),
  audit: args['sem-audit'] ? null : await medir('audit', audit),
  erros,
};
if (args['sem-audit']) erros.audit = 'pulado com --sem-audit';
gravarJson(path.join(SAIDA, 'atual.json'), atual);
console.log(`gravado ${path.relative(RAIZ, path.join(SAIDA, 'atual.json'))}`);
