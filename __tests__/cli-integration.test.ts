import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const cli = path.join(__dirname, '..', 'bin', 'nuada');

function run(args: string[], cwd = path.join(__dirname, '..')) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    cwd,
  });
}

describe('nuada CLI', () => {
  it('prints version 2.0.0', () => {
    const result = run(['--version']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('2.0.0');
  });

  it('prints help with v2 commands', () => {
    const result = run(['--help']);
    expect(result.status).toBe(0);
    expect(`${result.stdout}${result.stderr}`).toContain('make:controller');
    expect(`${result.stdout}${result.stderr}`).toContain('make:component');
    expect(`${result.stdout}${result.stderr}`).toContain('recipe:crud');
  });

  it('prints command help instead of starting prompts', () => {
    const created = run(['new', '--help']);
    expect(created.status).toBe(0);
    expect(created.stdout).toContain('Usage: nuada new <project-name>');
    expect(created.stdout).not.toContain('Project name?');

    const adapter = run(['make:adapter', '--help']);
    expect(adapter.status).toBe(0);
    expect(adapter.stdout).toContain('Usage: nuada make:adapter');

    const multer = run(['make:multer', '--help']);
    expect(multer.status).toBe(0);
    expect(multer.stdout).toContain('Usage: nuada make:multer');
    expect(multer.stdout).not.toContain('Upload cardinality?');
  });

  it('creates a project with nuada new --yes', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-cli-'));
    const result = run(
      ['new', 'demo', '--yes', '--api-only', '--database', 'sqlite'],
      cwd,
    );
    expect(result.status).toBe(0);
    expect(fs.existsSync(path.join(cwd, 'demo', 'nuada.config.json'))).toBe(true);
  });
});
