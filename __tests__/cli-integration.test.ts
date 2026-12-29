import { spawnSync } from 'node:child_process';
import path from 'node:path';

const cli = path.join(__dirname, '..', 'bin', 'nuada');

function run(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    cwd: path.join(__dirname, '..'),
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
  });

  it('parses nuada new flags without generating a project yet', () => {
    const result = run(['new', 'demo', '--yes', '--api-only', '--database', 'sqlite']);
    expect(result.status).toBe(1);
    expect(`${result.stdout}${result.stderr}`).toContain('nuada new');
  });
});
