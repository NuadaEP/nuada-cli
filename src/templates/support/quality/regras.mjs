export const BLOCOS = ['coverage', 'duplication', 'violations', 'oversized'];
export const METRICAS_COBERTURA = ['lines', 'statements', 'functions', 'branches'];
const LIMITES = ['limiteLinhas', 'limiteBytes'];

const REGUA = [/^quality\/config\.json$/, /^scripts\/quality\//, /^jest\.config\./];

export const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const vazio = (x) => x === null || x === undefined;
const contar = (o) => Object.keys(o || {}).length;

export function reguaAlterada(arquivos = []) {
  return arquivos.filter((f) => REGUA.some((re) => re.test(f.split('\\').join('/'))));
}

export function ordenar(v) {
  if (Array.isArray(v)) return v.map(ordenar);
  if (!v || typeof v !== 'object') return v;
  return Object.fromEntries(
    Object.keys(v)
      .sort()
      .map((k) => [k, ordenar(v[k])]),
  );
}
export const mesmoJson = (a, b) => JSON.stringify(ordenar(a ?? null)) === JSON.stringify(ordenar(b ?? null));

const reg = (tipo, bloco, metrica, de, para, extra = {}) => ({
  tipo,
  bloco,
  metrica,
  de,
  para,
  ...extra,
});

function compararCobertura(ref, med, tol) {
  const out = { piorou: [], melhorou: [] };
  for (const m of METRICAS_COBERTURA) {
    if (vazio(ref[m])) continue;
    const b = r2(ref[m]);
    const a = vazio(med[m]) ? null : r2(med[m]);
    if (a === null) out.piorou.push(reg('nao-medido', 'coverage', m, b, null));
    else if (a < r2(b - tol)) out.piorou.push(reg('cobertura', 'coverage', m, b, a));
    else if (a > b) out.melhorou.push(reg('cobertura', 'coverage', m, b, a));
  }
  return out;
}

function naoSobe(out, tipo, bloco, metrica, b, a, extra) {
  if (a > b) out.piorou.push(reg(tipo, bloco, metrica, b, a, extra));
  else if (a < b) out.melhorou.push(reg(tipo, bloco, metrica, b, a, extra));
}

function compararDuplicacao(ref, med) {
  const out = { piorou: [], melhorou: [] };
  naoSobe(out, 'duplicacao', 'duplication', 'percentage', r2(ref.percentage), r2(med.percentage));
  naoSobe(out, 'duplicacao', 'duplication', 'fragments', ref.fragments, med.fragments);
  return out;
}

function compararViolacoes(ref, med) {
  const out = { piorou: [], melhorou: [] };
  naoSobe(out, 'violacao', 'violations', 'total', ref.total, med.total);
  for (const [arquivo, regras] of Object.entries(med.porArquivo || {})) {
    for (const [regra, n] of Object.entries(regras)) {
      const antes = ref.porArquivo?.[arquivo]?.[regra] ?? 0;
      if (n > antes) out.piorou.push(reg('violacao', 'violations', 'regra', antes, n, { arquivo, regra }));
    }
  }
  return out;
}

function compararLimites(ref, med, out) {
  for (const [area, lb] of Object.entries(ref.limites || {})) {
    const la = med.limites?.[area];
    if (!la) out.piorou.push(reg('limite-afrouxado', 'oversized', 'area', area, null, { area }));
    else {
      for (const k of LIMITES) {
        if (la[k] > lb[k]) out.piorou.push(reg('limite-afrouxado', 'oversized', k, lb[k], la[k], { area }));
      }
    }
  }
}

function mudancaDeTamanho(fb, fa) {
  if (!fb) return ['piorou', 'novo'];
  if (fa.lines > fb.lines || fa.bytes > fb.bytes) return ['piorou', 'cresceu'];
  if (fa.lines < fb.lines || fa.bytes < fb.bytes) return ['melhorou', 'encolheu'];
  return [null];
}

function compararArquivosGrandes(ref, med, out) {
  for (const [arquivo, fa] of Object.entries(med.arquivos || {})) {
    const fb = ref.arquivos?.[arquivo];
    const [lado, metrica] = mudancaDeTamanho(fb, fa);
    if (lado) out[lado].push(reg('arquivo-grande', 'oversized', metrica, fb ?? null, fa, { arquivo }));
  }
  for (const [arquivo, fb] of Object.entries(ref.arquivos || {})) {
    if (!med.arquivos?.[arquivo]) {
      out.melhorou.push(reg('arquivo-grande', 'oversized', 'saiu', fb, null, { arquivo }));
    }
  }
}

function compararGrandes(ref, med) {
  const out = { piorou: [], melhorou: [] };
  compararLimites(ref, med, out);
  compararArquivosGrandes(ref, med, out);
  naoSobe(out, 'arquivo-grande', 'oversized', 'quantidade', contar(ref.arquivos), contar(med.arquivos));
  return out;
}

const COMPARAR = {
  coverage: compararCobertura,
  duplication: compararDuplicacao,
  violations: compararViolacoes,
  oversized: compararGrandes,
};

function compararTudo(ref, med, tol) {
  const out = { piorou: [], melhorou: [] };
  for (const bloco of BLOCOS) {
    if (vazio(ref?.[bloco])) continue;
    if (vazio(med?.[bloco])) {
      out.piorou.push(reg('nao-medido', bloco, bloco, 'medido', null));
      continue;
    }
    const r = COMPARAR[bloco](ref[bloco], med[bloco], tol);
    out.piorou.push(...r.piorou);
    out.melhorou.push(...r.melhorou);
  }
  return out;
}

export function avaliarAudit(audit) {
  const regressoes = [];
  const avisos = [];
  if (vazio(audit)) regressoes.push(reg('audit-ausente', 'audit', 'audit', null, null));
  else if (audit.critical > 0) regressoes.push(reg('audit-critico', 'audit', 'critical', 0, audit.critical));
  if (audit?.high > 0) avisos.push({ tipo: 'audit-alto', quantidade: audit.high });
  return { regressoes, avisos };
}

export function baselineFrouxo(novo, vigente) {
  if (!vigente) return [];
  return compararTudo(vigente, novo, 0).piorou.map((x) =>
    x.tipo === 'nao-medido' && x.metrica === x.bloco
      ? { ...x, tipo: 'baseline-frouxo', metrica: 'bloco-removido', de: 'presente' }
      : { ...x, tipo: 'baseline-frouxo' },
  );
}

export function baselineAlemDoCodigo(novo, atual, tol = 0) {
  if (!novo) return [];
  return compararTudo(novo, atual, tol)
    .piorou.filter((x) => x.tipo !== 'nao-medido')
    .map((x) => ({ ...x, tipo: 'baseline-alem-do-codigo' }));
}

export function avaliar({ atual, baseline = null, baselinePR = null, tolerancia = 0, alterados = [] }) {
  const comparado = baseline ? compararTudo(baseline, atual, tolerancia) : { piorou: [], melhorou: [] };
  const audit = avaliarAudit(atual.audit);
  const baselineMudou = baselinePR !== null && !mesmoJson(baselinePR, baseline);
  const regressoes = [
    ...comparado.piorou,
    ...audit.regressoes,
    ...(baselineMudou ? [...baselineFrouxo(baselinePR, baseline), ...baselineAlemDoCodigo(baselinePR, atual, tolerancia)] : []),
  ];
  const regua = reguaAlterada(alterados);
  const status = regressoes.length ? 'falhou' : baseline ? 'passou' : 'bootstrap';
  return {
    status,
    regressoes,
    melhorias: comparado.melhorou,
    avisos: [
      ...(baseline ? [] : BLOCOS.filter((b) => vazio(atual[b])).map((bloco) => ({
        tipo: 'medicao-ausente',
        bloco,
        motivo: atual.erros?.[bloco],
      }))),
      ...audit.avisos,
      ...(regua.length ? [{ tipo: 'regua-alterada', arquivos: regua }] : []),
    ],
    baselineMudou,
  };
}

const PRIMEIRO = {
  coverage: (a) => Object.fromEntries(METRICAS_COBERTURA.map((m) => [m, r2(a[m])])),
  duplication: (a) => ({ percentage: r2(a.percentage), fragments: a.fragments }),
  violations: (a) => ({ total: a.total, porArquivo: a.porArquivo || {} }),
  oversized: (a) => ({ limites: a.limites || {}, arquivos: a.arquivos || {} }),
};

function violacoesPropostas(b, a) {
  const porArquivo = {};
  for (const [arquivo, regras] of Object.entries(b.porArquivo || {})) {
    for (const [regra, q] of Object.entries(regras)) {
      const agora = a.porArquivo?.[arquivo]?.[regra] ?? 0;
      if (agora > 0) (porArquivo[arquivo] ||= {})[regra] = Math.min(q, agora);
    }
  }
  return { total: Math.min(b.total, a.total), porArquivo };
}

function grandesPropostos(b, a) {
  const limites = { ...(a.limites || {}) };
  for (const [area, lb] of Object.entries(b.limites || {})) {
    const la = a.limites?.[area];
    limites[area] = la
      ? Object.fromEntries(LIMITES.map((k) => [k, Math.min(lb[k], la[k])]))
      : lb;
  }
  const arquivos = {};
  for (const [arquivo, fb] of Object.entries(b.arquivos || {})) {
    const fa = a.arquivos?.[arquivo];
    if (fa) arquivos[arquivo] = { lines: Math.min(fb.lines, fa.lines), bytes: Math.min(fb.bytes, fa.bytes) };
  }
  return { limites, arquivos };
}

const MELHOR = {
  coverage: (b, a) =>
    Object.fromEntries(
      METRICAS_COBERTURA.map((m) => [m, r2(Math.max(b[m] ?? -Infinity, a[m] ?? -Infinity))]),
    ),
  duplication: (b, a) => ({
    percentage: r2(Math.min(b.percentage, a.percentage)),
    fragments: Math.min(b.fragments, a.fragments),
  }),
  violations: violacoesPropostas,
  oversized: grandesPropostos,
};

export function proporBaseline(baseline, atual) {
  const out = {};
  for (const bloco of BLOCOS) {
    const b = baseline?.[bloco];
    const a = atual?.[bloco];
    if (vazio(a)) {
      if (!vazio(b)) out[bloco] = b;
    } else if (!baseline) out[bloco] = PRIMEIRO[bloco](a);
    else if (!vazio(b)) out[bloco] = MELHOR[bloco](b, a);
  }
  return ordenar(out);
}

export const MARCADOR = '<!-- quality-gate -->';
const TITULO = { passou: 'PASSOU', falhou: 'FALHOU', bootstrap: 'SEM BASELINE' };
const FRASE = {
  passou: 'Nenhuma métrica piorou em relação ao baseline do destino.',
  falhou: 'Há regressão em relação ao baseline do destino, listada abaixo.',
  bootstrap: 'Nada foi comparado: esta é a primeira medição.',
};

export function renderizarMarkdown({ resultado, atual, baseline, contexto = {} }) {
  const { status, regressoes, avisos } = resultado;
  const origem = baseline
    ? `Baseline: \`quality/baseline.json\` de \`${String(contexto.base || '').slice(0, 12)}\`.`
    : 'O destino ainda não tem `quality/baseline.json`.';
  const rodape = contexto.runUrl ? `[Run do CI](${contexto.runUrl})` : 'Rodada local';
  const cobB = baseline?.coverage || {};
  const cobA = atual.coverage || {};
  return [
    MARCADOR,
    `## Quality gate: ${TITULO[status] || 'NÃO RODOU'}`,
    '',
    FRASE[status] || '',
    '',
    origem,
    '',
    '### Cobertura',
    '',
    '| Métrica | Baseline | Agora |',
    '| --- | --- | --- |',
    ...METRICAS_COBERTURA.map((m) => `| ${m} | ${cobB[m] ?? '—'} | ${cobA[m] ?? '—'} |`),
    '',
    '### Regressões',
    '',
    ...(regressoes.length
      ? regressoes.map((r) => `- ${r.tipo} ${r.bloco} ${r.metrica}: ${r.de} → ${r.para}`)
      : ['Nenhuma.']),
    '',
    ...(avisos.length ? ['### Avisos', '', ...avisos.map((a) => `- ${a.tipo}`), ''] : []),
    '---',
    `${rodape} · artefato \`quality-report\`.`,
    '',
  ].join('\n');
}
