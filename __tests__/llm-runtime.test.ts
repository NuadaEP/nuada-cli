import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { type GluegunToolbox } from 'gluegun';

import { createDefaultConfig } from '../src/config/defaults';
import {
  generateAuthentication,
  generateModel,
  generateMulter,
  generateScaffold,
} from '../src/generators/api';
import { generateNewProject } from '../src/generators/generate-new-project';
import { rebuildManifest } from '../src/manifest/rebuild';
import { afterSuccessfulGeneration } from '../src/runtime/after-generation';
import { reportProcessor } from '../src/runtime/command-result';
import { writeDeltaDocs } from '../src/runtime/delta-docs';
import {
  beginGenerationSession,
  getGenerationSession,
  recordCommandResult,
  recordSessionFiles,
  resetGenerationSession,
  stripSessionFlags,
} from '../src/runtime/generation-session';
import {
  copyProjectTree,
  diffSnapshots,
  snapshotProject,
} from '../src/runtime/project-snapshot';
import { teach } from '../src/runtime/teach';
import { fail, ok } from '../src/shared/domain';

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-runtime-'));
}

function toolbox(partial: {
  first?: string;
  second?: string;
  array?: string[];
  options?: Record<string, unknown>;
}): GluegunToolbox {
  return {
    parameters: {
      first: partial.first,
      second: partial.second,
      array: partial.array,
      options: partial.options ?? {},
    },
    print: {
      success: jest.fn(),
      error: jest.fn(),
      info: jest.fn(),
      warning: jest.fn(),
    },
  } as unknown as GluegunToolbox;
}

async function createApiProject(): Promise<string> {
  const cwd = tempDir();
  const created = await generateNewProject(
    {
      ...createDefaultConfig('ledger', 'api-only'),
      database: 'sqlite',
    },
    cwd,
  );
  expect(created.success).toBe(true);
  return path.join(cwd, 'ledger');
}

describe('llm runtime helpers', () => {
  afterEach(() => {
    resetGenerationSession();
    process.exitCode = 0;
  });

  it('formats teaching errors and session flags', () => {
    expect(
      teach('Missing name.', 'pass a name', 'nuada make:model billing invoice'),
    ).toContain('Next: pass a name');
    expect(stripSessionFlags(['make:model', '--dry-run', '--json', 'billing'])).toEqual(
      ['make:model', 'billing'],
    );
    beginGenerationSession(['make:model', '--json']);
    expect(getGenerationSession().json).toBe(true);
    beginGenerationSession(['generate', '--dry-run']);
    expect(getGenerationSession().command).toBe('generate');
    expect(getGenerationSession().dryRun).toBe(true);
    recordCommandResult(false, 'nope');
    recordSessionFiles(['a.ts'], [{ path: 'a.ts', status: 'created', diff: '' }]);
    expect(getGenerationSession().files).toEqual(['a.ts']);
  });

  it('diffs snapshots and copies a project tree', () => {
    const root = tempDir();
    fs.writeFileSync(path.join(root, 'keep.ts'), 'one\n');
    fs.mkdirSync(path.join(root, 'node_modules'));
    fs.writeFileSync(path.join(root, 'node_modules', 'skip.js'), 'nope');
    const copy = tempDir();
    copyProjectTree(root, copy);
    expect(fs.existsSync(path.join(copy, 'keep.ts'))).toBe(true);
    expect(fs.existsSync(path.join(copy, 'node_modules'))).toBe(false);

    const before = snapshotProject(root);
    fs.writeFileSync(path.join(root, 'keep.ts'), 'two\n');
    fs.writeFileSync(path.join(root, 'new.ts'), 'new\n');
    const diffs = diffSnapshots(before, snapshotProject(root));
    expect(diffs.map((diff) => diff.status).sort()).toEqual(['created', 'modified']);
  });

  it('rebuilds the manifest and writes delta docs', async () => {
    const root = await createApiProject();
    const manifest = rebuildManifest(root);
    expect(manifest.success).toBe(true);
    expect(
      manifest.data.data?.contexts.some((context) => context.name === 'sample'),
    ).toBe(true);

    writeDeltaDocs(root, 'make:model', 'Generated model.', [
      'apps/api/src/context/billing/domain/modules/entities/invoice.entity.ts',
    ]);
    expect(
      fs.readFileSync(path.join(root, 'docs/llm/last-delta.md'), 'utf8'),
    ).toContain('invoice.entity.ts');

    const original = process.cwd();
    process.chdir(root);
    try {
      beginGenerationSession(['make:model']);
      recordCommandResult(true, 'Generated model.');
      recordSessionFiles(['apps/api/src/context/sample/sample.container.ts']);
      afterSuccessfulGeneration(root);
      expect(fs.existsSync(path.join(root, 'nuada.manifest.json'))).toBe(true);
    } finally {
      process.chdir(original);
    }
  });

  it('fails manifest rebuild without config', () => {
    const result = rebuildManifest(tempDir());
    expect(result.success).toBe(false);
  });

  it('reports processor results and generates api artifacts in process', async () => {
    const root = await createApiProject();
    const fake = toolbox({});
    reportProcessor(fake, fail('broken'));
    expect(process.exitCode).toBe(1);
    process.exitCode = 0;
    reportProcessor(fake, ok('done'));

    const model = await generateModel({
      context: 'billing',
      name: 'invoice',
      fields: [{ name: 'amount', type: 'number' }],
      cwd: root,
    });
    expect(model.success).toBe(true);

    const scaffold = await generateScaffold({
      context: 'billing',
      name: 'payment',
      fields: [{ name: 'amount', type: 'number' }],
      cwd: root,
    });
    expect(scaffold.success).toBe(true);

    const auth = await generateAuthentication({
      auth: 'jwt',
      oauthStrategies: [],
      cwd: root,
    });
    expect(auth.success).toBe(true);

    const upload = await generateMulter({
      options: { cardinality: 'single', mime: ['all'] },
      cwd: root,
    });
    expect(upload.success).toBe(true);
  });

  it('runs recipe commands against a generated project', async () => {
    const root = await createApiProject();
    const original = process.cwd();
    process.chdir(root);
    try {
      const crud = require('../src/commands/recipe-crud') as {
        run: (toolbox: GluegunToolbox) => Promise<unknown>;
      };
      const auth = require('../src/commands/recipe-auth') as {
        run: (toolbox: GluegunToolbox) => Promise<unknown>;
      };
      const upload = require('../src/commands/recipe-upload') as {
        run: (toolbox: GluegunToolbox) => Promise<unknown>;
      };

      await crud.run(
        toolbox({
          first: 'sales',
          second: 'order',
          array: ['sales', 'order', 'total:number'],
        }),
      );
      await auth.run(toolbox({}));
      await upload.run(toolbox({}));

      expect(
        fs.existsSync(
          path.join(
            root,
            'apps/api/src/context/sales/infra/presentation/order.controller.ts',
          ),
        ),
      ).toBe(true);
      expect(fs.existsSync(path.join(root, 'apps/api/src/shared/http/upload.ts'))).toBe(
        true,
      );
    } finally {
      process.chdir(original);
    }
  });
});
