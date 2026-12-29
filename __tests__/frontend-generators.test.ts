import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createDefaultConfig } from '../src/config/defaults';
import { type NuadaConfig } from '../src/config/types';
import { resolveFrontendTarget } from '../src/generators/frontend-target';
import { generateNewProject } from '../src/generators/generate-new-project';
import { parseContextFieldSpec } from '../src/parsers/context-fields';
import { readFrontendCliArgs } from '../src/parsers/frontend-args';

const cli = path.join(__dirname, '..', 'bin', 'nuada');

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-frontend-'));
}

function run(args: string[], cwd: string) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    cwd,
  });
}

async function createProject(
  name: string,
  slice: 'web-only' | 'mobile-only' | 'mobile-web',
  extras: Partial<NuadaConfig> = {},
): Promise<string> {
  const cwd = tempDir();
  const config = {
    ...createDefaultConfig(name, slice),
    ...extras,
  };
  const created = await generateNewProject(config, cwd);
  expect(created.success).toBe(true);
  return path.join(cwd, name);
}

describe('frontend target resolution', () => {
  it('defaults to web when both apps exist', () => {
    const resolved = resolveFrontendTarget(
      'make:component',
      {},
      { api: false, web: true, mobile: true },
    );
    expect(resolved.data.data).toBe('web');
  });

  it('defaults to mobile when web is absent', () => {
    const resolved = resolveFrontendTarget(
      'make:page',
      {},
      { api: false, web: false, mobile: true },
    );
    expect(resolved.data.data).toBe('mobile');
  });

  it('rejects mixed flags and missing apps', () => {
    expect(
      resolveFrontendTarget(
        'make:component',
        { web: true, mobile: true },
        { api: false, web: true, mobile: true },
      ).success,
    ).toBe(false);
    expect(
      resolveFrontendTarget(
        'make:page',
        { web: true },
        { api: false, web: false, mobile: true },
      ).success,
    ).toBe(false);
  });
});

describe('context field parser', () => {
  it('accepts scalars and existing type names', () => {
    expect(parseContextFieldSpec('title:string').data.data).toEqual({
      name: 'title',
      type: 'string',
    });
    expect(parseContextFieldSpec('record:SampleRecord').data.data).toEqual({
      name: 'record',
      type: 'ref',
      ref: 'SampleRecord',
    });
  });
});

describe('frontend argv parser', () => {
  it('keeps boolean flags from consuming the next positional', () => {
    expect(
      readFrontendCliArgs([
        'node',
        'nuada',
        'make:context',
        '--web',
        'session',
        'token:string',
        'active:boolean',
      ]),
    ).toEqual({
      name: 'session',
      fields: ['token:string', 'active:boolean'],
      options: { web: true },
    });
  });
});

describe('frontend make commands', () => {
  it('generates next web component, page, and context with sibling tests', async () => {
    const root = await createProject('atlas', 'web-only');

    expect(run(['make:component', 'StatCard', '--web'], root).status).toBe(0);
    expect(run(['make:page', 'billing', '--web'], root).status).toBe(0);
    expect(
      run(['make:context', '--web', 'session', 'token:string', 'active:boolean'], root)
        .status,
    ).toBe(0);

    expect(
      fs.existsSync(path.join(root, 'apps/web/src/components/stat-card.tsx')),
    ).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/web/tsconfig.jest.json'))).toBe(true);
    expect(
      fs.existsSync(path.join(root, 'apps/web/test/components/stat-card.test.ts')),
    ).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/web/src/app/billing/page.tsx'))).toBe(
      true,
    );
    expect(
      fs.existsSync(path.join(root, 'apps/web/test/app/billing/page.test.ts')),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(root, 'apps/web/src/contexts/session-context.tsx')),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(root, 'apps/web/test/contexts/session-context.test.ts')),
    ).toBe(true);
    expect(fs.existsSync(path.join(root, 'packages/sdk/src/session.ts'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'packages/sdk/test/session.test.ts'))).toBe(
      true,
    );
    expect(
      fs.readFileSync(path.join(root, 'packages/sdk/src/index.ts'), 'utf8'),
    ).toContain("export * from './session';");
    expect(
      fs.readFileSync(path.join(root, 'packages/sdk/src/session.ts'), 'utf8'),
    ).toContain('token: string');
    expect(
      fs.readFileSync(path.join(root, 'packages/sdk/src/session.ts'), 'utf8'),
    ).toContain('active: boolean');
    expect(
      fs.readFileSync(
        path.join(root, 'apps/web/src/contexts/session-context.tsx'),
        'utf8',
      ),
    ).toContain("token: ''");
  });

  it('generates a react page under src/pages', async () => {
    const root = await createProject('studio', 'web-only', {
      webFramework: 'react',
    });

    expect(run(['make:page', 'Inbox', '--web'], root).status).toBe(0);
    expect(
      fs.readFileSync(path.join(root, 'apps/web/src/pages/inbox-page.tsx'), 'utf8'),
    ).toContain('export function InboxPage');
    expect(
      fs.readFileSync(path.join(root, 'apps/web/src/pages/inbox-page.tsx'), 'utf8'),
    ).toContain('NuadaPage');
    expect(
      fs.existsSync(path.join(root, 'apps/web/test/pages/inbox-page.test.ts')),
    ).toBe(true);
  });

  it('generates mobile artifacts and defaults to mobile when web is absent', async () => {
    const root = await createProject('pocket', 'mobile-only');

    expect(run(['make:component', 'Badge'], root).status).toBe(0);
    expect(run(['make:page', 'profile', '--mobile'], root).status).toBe(0);
    expect(
      run(['make:context', 'cart', '--mobile', '--type', 'SampleRecord'], root).status,
    ).toBe(0);

    expect(
      fs.readFileSync(path.join(root, 'apps/mobile/src/components/badge.tsx'), 'utf8'),
    ).toContain('react-native');
    expect(
      fs.existsSync(path.join(root, 'apps/mobile/src/components/badge-label.ts')),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(root, 'apps/mobile/src/screens/profile-title.ts')),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(root, 'apps/mobile/src/screens/profile-screen.tsx')),
    ).toBe(true);
    expect(
      fs.readFileSync(
        path.join(root, 'apps/mobile/src/screens/profile-screen.tsx'),
        'utf8',
      ),
    ).toContain('nuadaStyles');
    expect(
      fs.readFileSync(
        path.join(root, 'apps/mobile/src/contexts/cart-context.tsx'),
        'utf8',
      ),
    ).toContain('SampleRecord');
    expect(
      fs.existsSync(path.join(root, 'apps/mobile/test/contexts/cart-context.test.ts')),
    ).toBe(true);
  });

  it('reuses SDK context types across web and mobile', async () => {
    const root = await createProject('harbor-share', 'mobile-web');

    expect(
      run(['make:context', '--web', 'cart', 'itemCount:number'], root).status,
    ).toBe(0);

    const mismatch = run(['make:context', '--mobile', 'cart', 'label:string'], root);
    expect(mismatch.status).toBe(1);
    expect(`${mismatch.stdout}${mismatch.stderr}`).toContain('different shape');

    const mobile = run(['make:context', '--mobile', 'cart', 'itemCount:number'], root);
    expect(mobile.status).toBe(0);
    expect(
      fs.existsSync(path.join(root, 'apps/web/src/contexts/cart-context.tsx')),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(root, 'apps/mobile/src/contexts/cart-context.tsx')),
    ).toBe(true);
    expect(
      fs.readFileSync(path.join(root, 'packages/sdk/src/cart.ts'), 'utf8'),
    ).toContain('itemCount: number');
  });

  it('references an existing type from a context field', async () => {
    const root = await createProject('harbor', 'mobile-web');

    const result = run(
      ['make:context', 'selection', '--web', 'record:SampleRecord'],
      root,
    );
    expect(result.status).toBe(0);
    expect(
      fs.readFileSync(path.join(root, 'packages/sdk/src/selection.ts'), 'utf8'),
    ).toContain('SampleRecord');
  });

  it('fails when the requested app is missing or the artifact exists', async () => {
    const root = await createProject('solo', 'web-only');

    const missingMobile = run(['make:component', 'Badge', '--mobile'], root);
    expect(missingMobile.status).toBe(1);
    expect(`${missingMobile.stdout}${missingMobile.stderr}`).toContain('apps.mobile');

    expect(run(['make:component', 'Badge', '--web'], root).status).toBe(0);
    const duplicate = run(['make:component', 'Badge', '--web'], root);
    expect(duplicate.status).toBe(1);
    expect(`${duplicate.stdout}${duplicate.stderr}`).toContain('already exists');
  });
});
