import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { readNuadaConfig } from '../src/config/io';

const cli = path.join(__dirname, '..', 'bin', 'nuada');

function generate(args: string[], cwd: string) {
  return spawnSync(process.execPath, [cli, 'new', ...args], {
    encoding: 'utf8',
    cwd,
  });
}

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-new-'));
}

describe('nuada new generation', () => {
  it('creates a sqlite api-only project without docker compose', () => {
    const cwd = tempDir();
    const result = generate(
      ['ledger', '--yes', '--api-only', '--database', 'sqlite'],
      cwd,
    );

    expect(result.status).toBe(0);
    const root = path.join(cwd, 'ledger');
    expect(fs.existsSync(path.join(root, 'apps/api/src/context/sample'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/web'))).toBe(false);
    expect(
      fs.existsSync(path.join(root, 'packages/database/prisma/schema.prisma')),
    ).toBe(true);
    expect(fs.existsSync(path.join(root, 'docker-compose.yml'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'turbo.json'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'pnpm-workspace.yaml'))).toBe(true);

    const config = readNuadaConfig(root);
    expect(config.data.data).toMatchObject({
      slice: 'api-only',
      database: 'sqlite',
      contexts: ['sample'],
    });
  });

  it('creates docker compose for a postgres full project', () => {
    const cwd = tempDir();
    const result = generate(['harbor', '--yes', '--full'], cwd);
    expect(result.status).toBe(0);

    const root = path.join(cwd, 'harbor');
    expect(fs.existsSync(path.join(root, 'docker-compose.yml'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/web/src/app/page.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/web/tailwind.config.ts'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/web/src/globals.css'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/mobile/App.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'packages/ui/src/index.ts'))).toBe(true);
    expect(
      fs.readFileSync(
        path.join(
          root,
          'apps/api/src/context/sample/infra/presentation/sample.routes.ts',
        ),
        'utf8',
      ),
    ).toContain('/samples');
  });

  it('honors --react and graphql without an api', () => {
    const cwd = tempDir();
    const result = generate(
      ['studio', '--yes', '--web-only', '--react', '--protocol', 'graphql'],
      cwd,
    );
    expect(result.status).toBe(0);

    const root = path.join(cwd, 'studio');
    expect(fs.existsSync(path.join(root, 'apps/web/vite.config.ts'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/api'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'packages/database'))).toBe(false);
    expect(readNuadaConfig(root).data.data?.webFramework).toBe('react');
    expect(readNuadaConfig(root).data.data?.protocol).toBe('graphql');
  });

  it('writes graphql sample files for the api', () => {
    const cwd = tempDir();
    const result = generate(
      ['orbit', '--yes', '--api-only', '--database', 'sqlite', '--protocol', 'graphql'],
      cwd,
    );
    expect(result.status).toBe(0);
    const root = path.join(cwd, 'orbit');
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/sample/infra/presentation/sample.resolver.ts',
        ),
      ),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(root, 'apps/api/src/shared/http/graphql-schema.ts')),
    ).toBe(true);
  });

  it('creates a mobile-only expo app', () => {
    const cwd = tempDir();
    const result = generate(['pocket', '--yes', '--mobile-only'], cwd);
    expect(result.status).toBe(0);
    const root = path.join(cwd, 'pocket');
    expect(
      fs.existsSync(path.join(root, 'apps/mobile/src/contexts/sample-context.tsx')),
    ).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/mobile/tailwind.config.js'))).toBe(true);
    expect(
      fs.readFileSync(path.join(root, 'apps/mobile/tailwind.config.js'), 'utf8'),
    ).toContain('tailwind-preset.cjs');
    expect(fs.existsSync(path.join(root, 'apps/web'))).toBe(false);
    expect(fs.readFileSync(path.join(root, '.npmrc'), 'utf8')).toContain(
      'node-linker=hoisted',
    );
  });
});
