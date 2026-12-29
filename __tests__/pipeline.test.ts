import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createDefaultConfig } from '../src/config/defaults';
import { readNuadaConfig, writeNuadaConfig } from '../src/config/io';
import { runGenerationPipeline } from '../src/pipeline/run-generation';

const templatesDir = path.join(__dirname, 'fixtures', 'templates');

describe('generation pipeline', () => {
  it('reads config, renders artifacts, writes sibling tests, and updates config', async () => {
    const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-pipeline-'));
    writeNuadaConfig(projectRoot, createDefaultConfig('demo'));

    const result = await runGenerationPipeline({
      projectRoot,
      templatesDir,
      requireConfig: true,
      actions: [
        {
          template: 'hello.ts.ejs',
          target: 'apps/api/src/context/sample/hello.ts',
          props: { name: 'nuada' },
          test: {
            template: 'hello.test.ts.ejs',
            target: 'apps/api/test/context/sample/hello.test.ts',
          },
        },
      ],
      updateConfig: (config) => ({
        ...config,
        contexts: [...config.contexts, 'sample'],
      }),
      lint: true,
    });

    expect(result.success).toBe(true);
    expect(
      fs.readFileSync(
        path.join(projectRoot, 'apps/api/src/context/sample/hello.ts'),
        'utf8',
      ),
    ).toContain("hello = 'nuada'");
    expect(
      fs.existsSync(
        path.join(projectRoot, 'apps/api/test/context/sample/hello.test.ts'),
      ),
    ).toBe(true);

    const config = readNuadaConfig(projectRoot);
    expect(config.data.data?.contexts).toEqual(['sample']);
  });

  it('fails when config is required and missing', async () => {
    const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-pipeline-'));
    const result = await runGenerationPipeline({
      projectRoot,
      templatesDir,
      actions: [],
      requireConfig: true,
    });

    expect(result.success).toBe(false);
  });
});
