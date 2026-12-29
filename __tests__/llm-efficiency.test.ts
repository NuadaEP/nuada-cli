import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const cli = path.join(__dirname, '..', 'bin', 'nuada');

function run(args: string[], cwd: string) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    cwd,
  });
}

function createProject(): string {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-llm-'));
  const created = run(
    ['new', 'ledger', '--yes', '--api-only', '--database', 'sqlite'],
    cwd,
  );
  expect(created.status).toBe(0);
  return path.join(cwd, 'ledger');
}

describe('llm token efficiency', () => {
  it('writes a project manifest and a complete sample context', () => {
    const root = createProject();
    const manifest = JSON.parse(
      fs.readFileSync(path.join(root, 'nuada.manifest.json'), 'utf8'),
    ) as { version: number; contexts: Array<{ name: string; routes: string[] }> };

    expect(manifest.version).toBe(2);
    expect(manifest.contexts.some((context) => context.name === 'sample')).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/sample/application/usecases/create-sample.usecase.ts',
        ),
      ),
    ).toBe(true);
    expect(
      fs.readFileSync(
        path.join(
          root,
          'apps/api/src/context/sample/infra/presentation/sample.routes.ts',
        ),
        'utf8',
      ),
    ).toContain('post(');
    expect(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8')).toContain(
      'Must not invent',
    );
  });

  it('teaches the next command when a model name is missing', () => {
    const root = createProject();
    const result = run(['make:model'], root);
    expect(result.status).toBe(1);
    expect(`${result.stdout}${result.stderr}`).toContain('Next:');
    expect(`${result.stdout}${result.stderr}`).toContain('Example:');
  });

  it('dry-runs make:model without writing files', () => {
    const root = createProject();
    const result = run(
      ['make:model', 'billing', 'invoice', 'amount:number', '--dry-run'],
      root,
    );
    expect(result.status).toBe(0);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/billing/domain/modules/entities/invoice.entity.ts',
        ),
      ),
    ).toBe(false);
    expect(`${result.stdout}${result.stderr}`).toContain('invoice.entity.ts');
  });

  it('prints json for make:model and writes contract tests', () => {
    const root = createProject();
    const result = run(
      ['make:model', 'billing', 'invoice', 'amount:number', '--json'],
      root,
    );
    expect(result.status).toBe(0);
    const payload = JSON.parse(result.stdout) as {
      success: boolean;
      files: string[];
    };
    expect(payload.success).toBe(true);
    expect(payload.files.some((file) => file.includes('invoice.entity.ts'))).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/test/context/billing/contracts/invoice.entity.contract.test.ts',
        ),
      ),
    ).toBe(true);
    expect(fs.existsSync(path.join(root, 'docs/llm/last-delta.md'))).toBe(true);
    const manifest = JSON.parse(
      fs.readFileSync(path.join(root, 'nuada.manifest.json'), 'utf8'),
    ) as { contexts: Array<{ name: string; models: string[] }> };
    expect(
      manifest.contexts.some(
        (context) => context.name === 'billing' && context.models.includes('invoice'),
      ),
    ).toBe(true);
  });

  it('runs recipe:crud and recipe:auth', () => {
    const root = createProject();
    expect(
      run(['recipe:crud', 'billing', 'invoice', 'amount:number'], root).status,
    ).toBe(0);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/billing/infra/presentation/invoice.controller.ts',
        ),
      ),
    ).toBe(true);
    expect(run(['recipe:auth'], root).status).toBe(0);
    expect(
      fs.existsSync(path.join(root, 'apps/api/src/shared/auth/jwt.adapter.ts')),
    ).toBe(true);
  });
});
