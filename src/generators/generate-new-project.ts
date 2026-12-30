import fs from 'node:fs';
import path from 'node:path';

import { type NuadaConfig } from '../config';
import { runGenerationPipeline } from '../pipeline';
import { rebuildManifest } from '../manifest/rebuild';
import { templatesDir } from '../runtime/paths';
import { fail, ok, type Processor } from '../shared/domain';
import { teach } from '../runtime/teach';
import { installProjectSupport } from '../support/install-project-support';
import { buildNewProjectActions } from './new-actions';
import { writeRsaKeyPair } from './rsa-keys';

export async function generateNewProject(
  config: NuadaConfig,
  cwd = process.cwd(),
): Promise<Processor<{ projectRoot: string; files: string[] }>> {
  const projectRoot = path.resolve(cwd, config.name);

  if (fs.existsSync(projectRoot)) {
    return fail(
      teach(
        `Directory already exists: ${projectRoot}`,
        'choose a new project name or remove the existing directory',
        'nuada new my-app --yes --full',
      ),
    );
  }

  fs.mkdirSync(projectRoot, { recursive: true });

  const nextConfig: NuadaConfig = {
    ...config,
    contexts: config.apps.api ? ['sample'] : [],
  };

  const result = await runGenerationPipeline({
    projectRoot,
    templatesDir: templatesDir(),
    actions: buildNewProjectActions(nextConfig),
    requireConfig: false,
    config: nextConfig,
    lint: false,
  });

  if (!result.success || !result.data.data) {
    fs.rmSync(projectRoot, { recursive: true, force: true });
    return fail(result.data.message);
  }

  const support = installProjectSupport(projectRoot, nextConfig);
  if (!support.success) {
    fs.rmSync(projectRoot, { recursive: true, force: true });
    return fail(support.data.message);
  }

  const envExample = path.join(projectRoot, '.env.example');
  if (fs.existsSync(envExample)) {
    const envContents = fs.readFileSync(envExample, 'utf8');
    fs.writeFileSync(path.join(projectRoot, '.env'), envContents, 'utf8');
    if (nextConfig.apps.api) {
      fs.writeFileSync(path.join(projectRoot, 'apps/api/.env'), envContents, 'utf8');
      fs.writeFileSync(
        path.join(projectRoot, 'packages/database/.env'),
        envContents,
        'utf8',
      );
    }
  }

  if (nextConfig.apps.api && nextConfig.rsa) {
    writeRsaKeyPair(path.join(projectRoot, 'apps/api'));
  }

  rebuildManifest(projectRoot);

  return ok(`Created ${config.name}.`, {
    projectRoot,
    files: result.data.data.files,
  });
}
