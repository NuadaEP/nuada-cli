import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const NO_WINDOWS = process.platform === 'win32';

export function lerConfig() {
  return JSON.parse(fs.readFileSync(path.join(RAIZ, 'quality', 'config.json'), 'utf8'));
}

export function argumentos(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) out._.push(a);
    else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[a.slice(2)] = argv[++i];
    else out[a.slice(2)] = true;
  }
  return out;
}

export function rodar(cmd, args, opcoes = {}) {
  const shell = NO_WINDOWS && ['pnpm', 'gh'].includes(cmd);
  const r = spawnSync(cmd, args, {
    cwd: RAIZ,
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
    shell,
    ...opcoes,
  });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || String(r.error || '') };
}

export const git = (...args) => rodar('git', args);

export function arquivosVersionados() {
  const r = git('ls-files', '-z');
  if (r.status !== 0) {
    const walk = (dir, acc = []) => {
      if (!fs.existsSync(dir)) return acc;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (
          entry.name === 'node_modules' ||
          entry.name === '.git' ||
          entry.name === 'coverage' ||
          entry.name === 'dist' ||
          entry.name === '.next' ||
          entry.name === '.turbo' ||
          entry.name === 'generated'
        ) {
          continue;
        }
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, acc);
        else acc.push(path.relative(RAIZ, full).split(path.sep).join('/'));
      }
      return acc;
    };
    return walk(RAIZ);
  }
  return r.stdout.split('\0').filter(Boolean);
}

export function filtrar(arquivos, alvo) {
  const raizes = (alvo.raizes || []).map((r) => r.replace(/\/?$/, '/'));
  const soltos = new Set(alvo.arquivos || []);
  return arquivos
    .filter(
      (f) =>
        soltos.has(f) ||
        ((raizes.length === 0 || raizes.some((r) => f.startsWith(r) || r === './')) &&
          (alvo.extensoes || []).some((e) => f.endsWith(e)) &&
          !(alvo.excluirSufixos || []).some((s) => f.endsWith(s)) &&
          !(alvo.excluirPrefixos || []).some((p) => f.startsWith(p))),
    )
    .sort();
}

export function areaDe(arquivo, areas) {
  return (
    areas.find((a) => a.prefixos.length && a.prefixos.some((p) => arquivo.startsWith(p))) ||
    areas.find((a) => !a.prefixos.length)
  );
}

export function gravarJson(arquivo, dados) {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, `${JSON.stringify(dados, null, 2)}\n`);
}
