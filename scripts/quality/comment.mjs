import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, argumentos } from './comum.mjs';

const args = argumentos();
const SAIDA = path.resolve(RAIZ, args.saida || '.quality-report');
const MARCADOR = '<!-- quality-gate -->';
const reportPath = path.join(SAIDA, 'report.md');

if (!fs.existsSync(reportPath)) {
  console.error('comment: report.md ausente');
  process.exit(2);
}

const body = fs.readFileSync(reportPath, 'utf8');
const repo = process.env.GITHUB_REPOSITORY;
const pr = process.env.GITHUB_REF?.match(/refs\/pull\/(\d+)\//)?.[1] || process.env.PR_NUMBER;
const token = process.env.GITHUB_TOKEN;

if (!repo || !pr || !token) {
  console.log('comment: fora de um pull request autenticado, relatório só no log');
  process.exit(0);
}

async function github(method, url, payload) {
  const response = await fetch(`https://api.github.com${url}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'nuada-quality-gate',
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  if (!response.ok) {
    throw new Error(`${method} ${url} -> ${response.status} ${await response.text()}`);
  }
  return response.status === 204 ? null : response.json();
}

const comments = await github('GET', `/repos/${repo}/issues/${pr}/comments?per_page=100`);
const existing = (comments || []).find((comment) => String(comment.body || '').includes(MARCADOR));

if (existing) {
  await github('PATCH', `/repos/${repo}/issues/comments/${existing.id}`, { body });
  console.log(`updated comment ${existing.id}`);
} else {
  const created = await github('POST', `/repos/${repo}/issues/${pr}/comments`, { body });
  console.log(`created comment ${created.id}`);
}
