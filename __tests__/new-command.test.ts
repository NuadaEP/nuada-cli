import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createDefaultConfig } from '../src/config/defaults';
import { readNuadaConfig } from '../src/config/io';
import { generateNewProject } from '../src/generators/generate-new-project';
import { writeRsaKeyPair } from '../src/generators/rsa-keys';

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

    const app = fs.readFileSync(path.join(root, 'apps/api/src/app.ts'), 'utf8');
    expect(app).toContain('helmet()');
    expect(app).toContain('cors(');
    expect(app).toContain('apiRateLimit');
    expect(fs.readFileSync(path.join(root, 'apps/api/package.json'), 'utf8')).toContain(
      '"helmet"',
    );
    expect(fs.readFileSync(path.join(root, 'apps/api/package.json'), 'utf8')).toContain(
      '"express-rate-limit"',
    );
    expect(
      fs.existsSync(path.join(root, 'apps/api/src/shared/http/rate-limit.ts')),
    ).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/api/keys/private.pem'))).toBe(false);
    expect(readNuadaConfig(root).data.data?.rsa).toBe(false);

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

  it('generates rsa keys and rs256 jwt wiring when --rsa is set', () => {
    const cwd = tempDir();
    const result = generate(
      ['vault', '--yes', '--api-only', '--database', 'sqlite', '--rsa'],
      cwd,
    );
    expect(result.status).toBe(0);

    const root = path.join(cwd, 'vault');
    expect(readNuadaConfig(root).data.data?.rsa).toBe(true);
    expect(
      fs.readFileSync(path.join(root, 'apps/api/keys/private.pem'), 'utf8'),
    ).toContain('BEGIN PRIVATE KEY');
    expect(
      fs.readFileSync(path.join(root, 'apps/api/keys/public.pem'), 'utf8'),
    ).toContain('BEGIN PUBLIC KEY');
    expect(
      fs.readFileSync(
        path.join(root, 'apps/api/src/shared/auth/auth.middleware.ts'),
        'utf8',
      ),
    ).toContain("algorithms: ['RS256']");
    expect(fs.readFileSync(path.join(root, '.env.example'), 'utf8')).toContain(
      'JWT_PRIVATE_KEY_PATH',
    );
    expect(fs.readFileSync(path.join(root, '.gitignore'), 'utf8')).toContain(
      'apps/api/keys/*.pem',
    );
  });

  it('skips rsa setup when --yes is used without --rsa', () => {
    const cwd = tempDir();
    const result = generate(
      ['plain', '--yes', '--api-only', '--database', 'sqlite'],
      cwd,
    );
    expect(result.status).toBe(0);

    const root = path.join(cwd, 'plain');
    expect(readNuadaConfig(root).data.data?.rsa).toBe(false);
    expect(fs.existsSync(path.join(root, 'apps/api/keys'))).toBe(false);
    expect(fs.readFileSync(path.join(root, '.env.example'), 'utf8')).toContain(
      'JWT_SECRET',
    );
    expect(
      fs.readFileSync(
        path.join(root, 'apps/api/src/shared/auth/auth.middleware.ts'),
        'utf8',
      ),
    ).toContain('env.jwtSecret');
  });

  it('writes rsa keys when generateNewProject is called with rsa enabled', async () => {
    const cwd = tempDir();
    const config = createDefaultConfig('direct', 'api-only');
    config.database = 'sqlite';
    config.rsa = true;
    const result = await generateNewProject(config, cwd);
    expect(result.success).toBe(true);
    expect(fs.existsSync(path.join(cwd, 'direct', 'apps/api/keys/private.pem'))).toBe(
      true,
    );
  });

  it('writes a readable rsa key pair', () => {
    const dir = tempDir();
    writeRsaKeyPair(dir);
    expect(fs.readFileSync(path.join(dir, 'keys/private.pem'), 'utf8')).toContain(
      'BEGIN PRIVATE KEY',
    );
    expect(fs.readFileSync(path.join(dir, 'keys/public.pem'), 'utf8')).toContain(
      'BEGIN PUBLIC KEY',
    );
  });
});
