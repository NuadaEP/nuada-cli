import fs from 'node:fs';
import path from 'node:path';

const SKIP = new Set([
  'node_modules',
  '.git',
  'coverage',
  '.turbo',
  'dist',
  '.next',
  'build',
  '.quality-report',
  '.expo',
]);

export function shouldSkipName(name: string): boolean {
  return SKIP.has(name);
}

export function copyProjectTree(source: string, destination: string): void {
  fs.cpSync(source, destination, {
    recursive: true,
    filter: (entry) => {
      const relative = path.relative(source, entry);
      if (!relative) {
        return true;
      }
      return !relative.split(path.sep).some((part) => SKIP.has(part));
    },
  });
}

export function snapshotProject(root: string): Map<string, string> {
  const files = new Map<string, string>();
  walk(root, root, files);
  return files;
}

function walk(root: string, current: string, files: Map<string, string>): void {
  if (!fs.existsSync(current)) {
    return;
  }

  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) {
      continue;
    }
    const full = path.join(current, entry.name);
    if (entry.isDirectory()) {
      walk(root, full, files);
      continue;
    }
    if (!entry.isFile()) {
      continue;
    }
    const relative = path.relative(root, full).split(path.sep).join('/');
    files.set(relative, fs.readFileSync(full, 'utf8'));
  }
}

export interface FileDiff {
  path: string;
  status: 'created' | 'modified' | 'deleted';
  diff: string;
}

export function diffSnapshots(
  before: Map<string, string>,
  after: Map<string, string>,
): FileDiff[] {
  const paths = [...new Set([...before.keys(), ...after.keys()])].sort();
  const diffs: FileDiff[] = [];

  for (const filePath of paths) {
    const previous = before.get(filePath);
    const next = after.get(filePath);
    if (previous === next) {
      continue;
    }
    if (previous === undefined && next !== undefined) {
      diffs.push({
        path: filePath,
        status: 'created',
        diff: unifiedDiff(filePath, '', next),
      });
      continue;
    }
    if (previous !== undefined && next === undefined) {
      diffs.push({
        path: filePath,
        status: 'deleted',
        diff: unifiedDiff(filePath, previous, ''),
      });
      continue;
    }
    diffs.push({
      path: filePath,
      status: 'modified',
      diff: unifiedDiff(filePath, previous ?? '', next ?? ''),
    });
  }

  return diffs;
}

function unifiedDiff(filePath: string, before: string, after: string): string {
  const left = before.split('\n');
  const right = after.split('\n');
  const lines = [`--- a/${filePath}`, `+++ b/${filePath}`];
  const max = Math.max(left.length, right.length);
  for (let index = 0; index < max; index += 1) {
    const oldLine = left[index];
    const newLine = right[index];
    if (oldLine === newLine) {
      continue;
    }
    if (oldLine !== undefined) {
      lines.push(`-${oldLine}`);
    }
    if (newLine !== undefined) {
      lines.push(`+${newLine}`);
    }
  }
  return `${lines.join('\n')}\n`;
}
