import fs from 'node:fs';
import path from 'node:path';

import { type NuadaConfig, findProjectRoot, readNuadaConfig } from '../config';
import { toCamelCase, toKebabCase, toPascalCase } from '../naming';
import { type ContextFieldSpec } from '../parsers/context-fields';
import { runGenerationPipeline } from '../pipeline';
import { templatesDir } from '../runtime/paths';
import { type Action, fail, ok, type Processor } from '../shared/domain';
import { appendExport } from './append-export';
import { ensureWebJestJsx } from './ensure-web-jest';
import { type FrontendTarget, resolveFrontendTarget } from './frontend-target';
import {
  componentHelperPath,
  componentSourcePath,
  contextSourcePath,
  frontendTestPath,
  pageHelperPath,
  pageSourcePath,
} from './frontend-paths';
import {
  findExistingType,
  referencedImports,
  resolveContextFields,
  type ExistingTypeRef,
  type ResolvedContextField,
} from './frontend-types';
import { buildTemplateProps } from './template-props';

export type FrontendArtifact = 'component' | 'page' | 'context';

export interface FrontendGenerationRequest {
  artifact: FrontendArtifact;
  name: string;
  options: Record<string, unknown>;
  fields?: ContextFieldSpec[];
  typeName?: string;
  cwd?: string;
}

interface LoadedProject {
  projectRoot: string;
  config: NuadaConfig;
  target: FrontendTarget;
}

function commandName(artifact: FrontendArtifact): string {
  return `make:${artifact}`;
}

function loadProject(request: FrontendGenerationRequest): Processor<LoadedProject> {
  const root = findProjectRoot(request.cwd ?? process.cwd());
  if (!root.success || !root.data.data) {
    return fail(root.data.message);
  }

  const config = readNuadaConfig(root.data.data);
  if (!config.success || !config.data.data) {
    return fail(config.data.message);
  }

  const target = resolveFrontendTarget(
    commandName(request.artifact),
    request.options,
    config.data.data.apps,
  );
  if (!target.success || !target.data.data) {
    return fail(target.data.message);
  }

  return ok('Project loaded.', {
    projectRoot: root.data.data,
    config: config.data.data,
    target: target.data.data,
  });
}

function assertMissing(projectRoot: string, targets: string[]): Processor<void> {
  for (const target of targets) {
    if (fs.existsSync(path.join(projectRoot, target))) {
      return fail(`File already exists: ${target}`);
    }
  }
  return ok('Targets are available.');
}

function reusableContextSdk(
  projectRoot: string,
  kebab: string,
  pascal: string,
  fields: ResolvedContextField[],
): Processor<boolean> {
  const source = path.join(projectRoot, 'packages/sdk/src', `${kebab}.ts`);
  const test = path.join(projectRoot, 'packages/sdk/test', `${kebab}.test.ts`);
  const sourceExists = fs.existsSync(source);
  const testExists = fs.existsSync(test);

  if (!sourceExists && !testExists) {
    return ok('SDK types are available.', false);
  }

  if (!sourceExists || !testExists) {
    return fail(`SDK files for ${kebab} are incomplete.`);
  }

  const current = fs.readFileSync(source, 'utf8');
  const sameShape =
    current.includes(`export interface ${pascal}State`) &&
    fields.every((field) => current.includes(`${field.name}: ${field.tsType};`));

  if (!sameShape) {
    return fail(
      `SDK type ${pascal}State already exists with a different shape. Reuse the same fields or pick a different context name.`,
    );
  }

  return ok('Reusing existing SDK types.', true);
}

function withTest(
  template: string,
  target: string,
  testTemplate: string,
  props: Record<string, unknown>,
): Action {
  return {
    template,
    target,
    props,
    test: {
      template: testTemplate,
      target: frontendTestPath(target),
      props,
    },
  };
}

function baseProps(
  config: NuadaConfig,
  name: string,
  target: FrontendTarget,
): Record<string, unknown> {
  const template = buildTemplateProps(config);
  return {
    ...template,
    name,
    kebab: toKebabCase(name),
    pascal: toPascalCase(name),
    camel: toCamelCase(name),
    target,
    isWeb: target === 'web',
    isMobile: target === 'mobile',
  };
}

async function writeActions(
  projectRoot: string,
  actions: Action[],
): Promise<Processor<{ files: string[] }>> {
  const result = await runGenerationPipeline({
    projectRoot,
    templatesDir: templatesDir(),
    actions,
    requireConfig: true,
    lint: false,
  });

  if (!result.success || !result.data.data) {
    return fail(result.data.message);
  }

  return ok('Generation completed.', { files: result.data.data.files });
}

async function generateComponentOrPage(
  request: FrontendGenerationRequest,
  project: LoadedProject,
): Promise<Processor<{ files: string[] }>> {
  const props = baseProps(project.config, request.name, project.target);
  const isPage = request.artifact === 'page';
  const source = isPage
    ? pageSourcePath(project.target, request.name, Boolean(props.isNext))
    : componentSourcePath(project.target, request.name);
  const testTarget = frontendTestPath(source);
  const helper =
    project.target === 'mobile'
      ? isPage
        ? pageHelperPath(request.name)
        : componentHelperPath(request.name)
      : undefined;
  const missing = assertMissing(
    project.projectRoot,
    helper ? [source, testTarget, helper] : [source, testTarget],
  );
  if (!missing.success) {
    return fail(missing.data.message);
  }

  if (project.target === 'web') {
    const jestReady = ensureWebJestJsx(project.projectRoot);
    if (!jestReady.success) {
      return fail(jestReady.data.message);
    }
  }

  const folder = isPage ? 'page' : 'component';
  const template =
    project.target === 'mobile'
      ? `make/${folder}/mobile.tsx.ejs`
      : props.isNext && isPage
        ? 'make/page/web-next.tsx.ejs'
        : `make/${folder}/web.tsx.ejs`;
  const testTemplate =
    project.target === 'mobile'
      ? `make/${folder}/mobile.test.ts.ejs`
      : `make/${folder}/web.test.ts.ejs`;
  const helperTemplate = isPage
    ? 'make/page/title.ts.ejs'
    : 'make/component/label.ts.ejs';

  const actions: Action[] = [
    withTest(template, source, testTemplate, {
      ...props,
      importPath: path
        .relative(path.dirname(testTarget), source)
        .replace(/\\/g, '/')
        .replace(/\.tsx$/, ''),
      helperImportPath: helper
        ? path
            .relative(path.dirname(testTarget), helper)
            .replace(/\\/g, '/')
            .replace(/\.ts$/, '')
        : undefined,
    }),
  ];

  if (helper) {
    actions.push({
      template: helperTemplate,
      target: helper,
      props,
    });
  }

  return writeActions(project.projectRoot, actions);
}

function sdkTargets(kebab: string): string[] {
  return [`packages/sdk/src/${kebab}.ts`, `packages/sdk/test/${kebab}.test.ts`];
}

async function generateContext(
  request: FrontendGenerationRequest,
  project: LoadedProject,
): Promise<Processor<{ files: string[] }>> {
  const fields = request.fields ?? [];
  const typeName =
    typeof request.options.type === 'string' ? request.options.type : request.typeName;

  if (fields.length > 0 && typeName) {
    return fail('Use either inline fields or --type, not both.');
  }

  const scope = buildTemplateProps(project.config).scope;
  let referencedType: ExistingTypeRef | undefined;
  let resolvedFields: ResolvedContextField[] = [];
  let fieldImports: ExistingTypeRef[] = [];

  if (typeName) {
    const existing = findExistingType(project.projectRoot, typeName, scope);
    if (!existing.success || !existing.data.data) {
      return fail(existing.data.message);
    }
    referencedType = existing.data.data;
  }

  if (fields.length > 0) {
    const resolved = resolveContextFields(project.projectRoot, fields, scope);
    if (!resolved.success || !resolved.data.data) {
      return fail(resolved.data.message);
    }
    resolvedFields = resolved.data.data;

    const imports = referencedImports(project.projectRoot, resolvedFields, scope);
    if (!imports.success || !imports.data.data) {
      return fail(imports.data.message);
    }
    fieldImports = imports.data.data;
  }

  if (project.target === 'web') {
    const jestReady = ensureWebJestJsx(project.projectRoot);
    if (!jestReady.success) {
      return fail(jestReady.data.message);
    }
  }

  const typesToExport = [...(referencedType ? [referencedType] : []), ...fieldImports];
  for (const item of typesToExport) {
    const sdkIndex = fs.readFileSync(
      path.join(project.projectRoot, 'packages/sdk/src/index.ts'),
      'utf8',
    );
    if (!sdkIndex.includes(item.name)) {
      const reexported = appendExport(
        project.projectRoot,
        'packages/sdk/src/index.ts',
        `export type { ${item.name} } from '${item.sdkImport}';`,
      );
      if (!reexported.success) {
        return fail(reexported.data.message);
      }
    }
  }

  const source = contextSourcePath(project.target, request.name);
  const testTarget = frontendTestPath(source);
  const kebab = toKebabCase(request.name);
  const pascal = toPascalCase(request.name);
  const sdkReuse =
    fields.length > 0
      ? reusableContextSdk(project.projectRoot, kebab, pascal, resolvedFields)
      : ok('No SDK types to reuse.', false);
  if (!sdkReuse.success || sdkReuse.data.data === undefined) {
    return fail(sdkReuse.data.message);
  }

  const extraTargets =
    fields.length > 0 && !sdkReuse.data.data ? sdkTargets(kebab) : [];
  const missing = assertMissing(project.projectRoot, [
    source,
    testTarget,
    ...extraTargets,
  ]);
  if (!missing.success) {
    return fail(missing.data.message);
  }

  const camel = toCamelCase(request.name);
  const props = {
    ...baseProps(project.config, request.name, project.target),
    fields: resolvedFields,
    hasFields: resolvedFields.length > 0,
    referencedType: referencedType?.name,
    referencedImport: referencedType?.importFrom,
    fieldImports,
    stateType: referencedType ? referencedType.name : `${pascal}State`,
    importPath: path
      .relative(path.dirname(testTarget), source)
      .replace(/\\/g, '/')
      .replace(/\.tsx$/, ''),
    sampleValue: resolvedFields.length
      ? `{ ${resolvedFields
          .map((field) => `${field.name}: ${field.defaultValue}`)
          .join(', ')} }`
      : `{ ready: false }`,
  };

  const actions: Action[] = [
    withTest(
      project.target === 'mobile'
        ? 'make/context/mobile.tsx.ejs'
        : 'make/context/web.tsx.ejs',
      source,
      project.target === 'mobile'
        ? 'make/context/mobile.test.ts.ejs'
        : 'make/context/web.test.ts.ejs',
      props,
    ),
  ];

  if (resolvedFields.length > 0 && !sdkReuse.data.data) {
    actions.push(
      withTest(
        'make/context/sdk.ts.ejs',
        `packages/sdk/src/${kebab}.ts`,
        'make/context/sdk.test.ts.ejs',
        props,
      ),
    );
  }

  const written = await writeActions(project.projectRoot, actions);
  if (!written.success || !written.data.data) {
    return written;
  }

  if (resolvedFields.length > 0) {
    const sdkExport = appendExport(
      project.projectRoot,
      'packages/sdk/src/index.ts',
      `export * from './${kebab}';`,
    );
    if (!sdkExport.success) {
      return fail(sdkExport.data.message);
    }
  }

  return ok(`Created ${camel} context.`, written.data.data);
}

export async function generateFrontendArtifact(
  request: FrontendGenerationRequest,
): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(request);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  if (request.artifact === 'context') {
    return generateContext(request, project.data.data);
  }

  return generateComponentOrPage(request, project.data.data);
}
