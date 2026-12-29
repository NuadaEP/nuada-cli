import fs from 'node:fs';
import path from 'node:path';

import { toCamelCase, toKebabCase, toPascalCase } from '../../naming';
import { fail, ok, type Processor } from '../../shared/domain';
import { buildTemplateProps } from '../template-props';
import { listDirectories } from './patch';
import { loadProject, requireApi } from './project';
import { relativeImport } from './names';
import { fileAction, runApiGeneration } from './run';
import { rebuildContextContainer } from './wire';

export const ADAPTER_SHARED_TARGET = 'shared';

export function listAdapterTargets(projectRoot: string): string[] {
  const contexts = listDirectories(projectRoot, 'apps/api/src/context');
  return [...contexts, ADAPTER_SHARED_TARGET];
}

export interface AdapterPlacement {
  target: string;
  kebab: string;
  pascal: string;
  camel: string;
  adapterClass: string;
  sourcePath: string;
  testPath: string;
  adapterImportFromTest: string;
  isShared: boolean;
  contextKebab: string;
  contextPascal: string;
}

export function resolveAdapterPlacement(
  target: string,
  name: string,
): Processor<AdapterPlacement> {
  const normalizedTarget = toKebabCase(target);
  const kebab = toKebabCase(name);
  const pascal = toPascalCase(name);
  const camel = toCamelCase(name);
  const adapterClass = `${pascal}Adapter`;
  const isShared = normalizedTarget === ADAPTER_SHARED_TARGET;

  const sourcePath = isShared
    ? `apps/api/src/shared/adapters/${kebab}.adapter.ts`
    : `apps/api/src/context/${normalizedTarget}/infra/adapters/${kebab}.adapter.ts`;
  const testPath = isShared
    ? `apps/api/test/shared/adapters/${kebab}.adapter.test.ts`
    : `apps/api/test/context/${normalizedTarget}/infra/adapters/${kebab}.adapter.test.ts`;

  return ok('Adapter placement resolved.', {
    target: normalizedTarget,
    kebab,
    pascal,
    camel,
    adapterClass,
    sourcePath,
    testPath,
    adapterImportFromTest: relativeImport(testPath, sourcePath),
    isShared,
    contextKebab: normalizedTarget,
    contextPascal: isShared ? 'Shared' : toPascalCase(normalizedTarget),
  });
}

export async function generateAdapter(input: {
  name: string;
  target: string;
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const api = requireApi(project.data.data.config, 'make:adapter');
  if (!api.success) {
    return fail(api.data.message);
  }

  const { root, config } = project.data.data;
  const targets = listAdapterTargets(root);
  const placement = resolveAdapterPlacement(input.target, input.name);
  if (!placement.success || !placement.data.data) {
    return fail(placement.data.message);
  }

  const resolved = placement.data.data;
  if (!resolved.isShared && !targets.includes(resolved.contextKebab)) {
    return fail(
      `Unknown bounded context "${resolved.contextKebab}". Choose one of: ${targets.join(', ')}.`,
    );
  }

  const adapterFile = path.join(root, resolved.sourcePath);
  if (fs.existsSync(adapterFile)) {
    return fail(`Adapter already exists at ${resolved.sourcePath}.`);
  }

  const base = buildTemplateProps(config);
  const props = {
    ...base,
    ...resolved,
  };

  const template = resolved.isShared
    ? 'make/adapter/shared.adapter.ts.ejs'
    : 'make/adapter/context.adapter.ts.ejs';
  const testTemplate = resolved.isShared
    ? 'make/adapter/shared.adapter.test.ts.ejs'
    : 'make/adapter/context.adapter.test.ts.ejs';

  return runApiGeneration({
    projectRoot: root,
    message: `Generated ${resolved.adapterClass} in ${resolved.target}.`,
    actions: [
      fileAction(template, resolved.sourcePath, props, {
        template: testTemplate,
        target: resolved.testPath,
      }),
    ],
    after: () => {
      if (resolved.isShared) {
        return ok('Shared adapter generated.');
      }

      return rebuildContextContainer(root, {
        context: resolved.contextKebab,
        contextKebab: resolved.contextKebab,
        contextPascal: resolved.contextPascal,
        contextCamel: toCamelCase(resolved.contextKebab),
        name: input.name,
        kebab: resolved.kebab,
        pascal: resolved.pascal,
        camel: resolved.camel,
        pluralKebab: resolved.kebab,
        pluralPascal: resolved.pascal,
        prismaModel: resolved.pascal,
        prismaDelegate: resolved.camel,
        sourceDir: `apps/api/src/context/${resolved.contextKebab}`,
        testDir: `apps/api/test/context/${resolved.contextKebab}`,
      });
    },
  });
}
