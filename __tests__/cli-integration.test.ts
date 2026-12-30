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
    expect(`${result.stdout}${result.stderr}`).toContain('generate');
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

    const generated = run(['generate', '--help']);
    expect(generated.status).toBe(0);
    expect(generated.stdout).toContain('Usage: nuada generate');
    expect(generated.stdout).not.toContain('What do you want to create?');
  });

  it('does not start the generate menu for recipe and make flags', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-cli-'));
    const created = run(
      ['new', 'demo', '--yes', '--api-only', '--database', 'sqlite'],
      cwd,
    );
    expect(created.status).toBe(0);
    const root = path.join(cwd, 'demo');

    const crud = run(
      ['recipe:crud', 'billing', 'invoice', 'amount:number', '--yes'],
      root,
    );
    expect(crud.status).toBe(0);
    expect(`${crud.stdout}${crud.stderr}`).not.toContain('What do you want to create?');

    const auth = run(['recipe:auth', '--yes'], root);
    expect(auth.status).toBe(0);
    expect(`${auth.stdout}${auth.stderr}`).not.toContain('What do you want to create?');

    const upload = run(['recipe:upload', '--yes'], root);
    expect(upload.status).toBe(0);
    expect(`${upload.stdout}${upload.stderr}`).not.toContain(
      'What do you want to create?',
    );

    const scaffold = run(
      ['make:scaffold', 'sales', 'order', 'total:number', '--yes'],
      root,
    );
    expect(scaffold.status).toBe(0);
    expect(`${scaffold.stdout}${scaffold.stderr}`).not.toContain(
      'What do you want to create?',
    );
  });

  it('refuses interactive generate without a terminal or with --yes', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-cli-'));
    const created = run(
      ['new', 'demo', '--yes', '--api-only', '--database', 'sqlite'],
      cwd,
    );
    expect(created.status).toBe(0);
    const root = path.join(cwd, 'demo');

    const blocked = run(['generate'], root);
    expect(blocked.status).toBe(1);
    expect(`${blocked.stdout}${blocked.stderr}`).toContain('interactive');
    expect(`${blocked.stdout}${blocked.stderr}`).toContain('recipe:crud');
    expect(`${blocked.stdout}${blocked.stderr}`).not.toContain(
      'What do you want to create?',
    );

    const yes = run(['generate', '--yes'], root);
    expect(yes.status).toBe(1);
    expect(`${yes.stdout}${yes.stderr}`).toContain('recipe:*');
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
