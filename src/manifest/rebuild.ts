import fs from 'node:fs';
import path from 'node:path';

import { readNuadaConfig } from '../config';
import { fail, ok, type Processor } from '../shared/domain';

export const NUADA_MANIFEST_FILENAME = 'nuada.manifest.json';

export interface ManifestContext {
  name: string;
  models: string[];
  adapters: string[];
  routes: string[];
}

export interface NuadaManifest {
  version: 2;
  apps: { api: boolean; web: boolean; mobile: boolean };
  contexts: ManifestContext[];
  sharedAdapters: string[];
}

export function rebuildManifest(projectRoot: string): Processor<NuadaManifest> {
  const config = readNuadaConfig(projectRoot);
  if (!config.success || !config.data.data) {
    return fail(config.data.message);
  }

  const manifest: NuadaManifest = {
    version: 2,
    apps: config.data.data.apps,
    contexts: listContexts(projectRoot),
    sharedAdapters: listAdapters(projectRoot, 'apps/api/src/shared/adapters'),
  };

  fs.writeFileSync(
    path.join(projectRoot, NUADA_MANIFEST_FILENAME),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );

  return ok('Manifest written.', manifest);
}

function listContexts(projectRoot: string): ManifestContext[] {
  const root = path.join(projectRoot, 'apps/api/src/context');
  if (!fs.existsSync(root)) {
    return [];
  }

  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((name) => ({
      name,
      models: listModels(projectRoot, name),
      adapters: listAdapters(
        projectRoot,
        `apps/api/src/context/${name}/infra/adapters`,
      ),
      routes: listRoutes(projectRoot, name),
    }));
}

function listModels(projectRoot: string, context: string): string[] {
  const folders = [
    `apps/api/src/context/${context}/domain/modules/entities`,
    `apps/api/src/context/${context}/domain/modules/aggregates`,
  ];
  const models: string[] = [];
  for (const folder of folders) {
    const directory = path.join(projectRoot, folder);
    if (!fs.existsSync(directory)) {
      continue;
    }
    for (const file of fs.readdirSync(directory)) {
      if (file.endsWith('.entity.ts') || file.endsWith('.aggregate.ts')) {
        models.push(file.replace(/\.(entity|aggregate)\.ts$/, ''));
      }
    }
  }
  return [...new Set(models)].sort();
}

function listAdapters(projectRoot: string, relative: string): string[] {
  const directory = path.join(projectRoot, relative);
  if (!fs.existsSync(directory)) {
    return [];
  }
  return fs
    .readdirSync(directory)
    .filter((file) => file.endsWith('.adapter.ts'))
    .map((file) => file.replace(/\.adapter\.ts$/, ''))
    .sort();
}

function listRoutes(projectRoot: string, context: string): string[] {
  const directory = path.join(
    projectRoot,
    `apps/api/src/context/${context}/infra/presentation`,
  );
  if (!fs.existsSync(directory)) {
    return [];
  }

  const routes: string[] = [];
  for (const file of fs.readdirSync(directory)) {
    if (!file.endsWith('.routes.ts')) {
      continue;
    }
    const source = fs.readFileSync(path.join(directory, file), 'utf8');
    for (const match of source.matchAll(
      /\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/g,
    )) {
      routes.push(`${match[1].toUpperCase()} ${match[2]}`);
    }
  }
  return [...new Set(routes)].sort();
}
