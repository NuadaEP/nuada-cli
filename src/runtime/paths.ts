import path from 'node:path';

export function cliRootDir(): string {
  return path.join(__dirname, '..');
}

export function templatesDir(): string {
  return path.join(cliRootDir(), 'templates');
}
