import fs from 'node:fs';
import path from 'node:path';

import { type FieldSpec } from '../../parsers/fields';
import { toPascalCase } from '../../naming';
import { fail, ok, type Processor } from '../../shared/domain';
import { generateModel } from './model';
import { defaultFields } from './fields';
import { readProjectFile } from './patch';
import { buildApiProps } from './props';
import { loadProject, requireApi } from './project';
import { generatePresentationValidator } from './presentation-validator';
import { fileAction, runApiGeneration } from './run';
import {
  ensureContextListed,
  ensureGraphqlSchema,
  ensureRestRoute,
  rebuildContextContainer,
  rebuildRootContainer,
} from './wire';

function fieldsFromDomainTypes(
  projectRoot: string,
  pascal: string,
): FieldSpec[] | undefined {
  const source = readProjectFile(projectRoot, 'packages/domain-types/src/index.ts');
  if (!source) {
    return undefined;
  }

  const match = source.match(
    new RegExp(`export interface ${pascal}Record \\{([\\s\\S]*?)\\}`),
  );
  if (!match) {
    return undefined;
  }

  const fields: FieldSpec[] = [];
  for (const line of match[1].split('\n')) {
    const parsed = line.trim().match(/^(\w+):\s*(\w+);$/);
    if (!parsed || parsed[1] === 'id') {
      continue;
    }
    const tsType = parsed[2];
    const type =
      tsType === 'number' ? 'number' : tsType === 'boolean' ? 'boolean' : 'string';
    fields.push({ name: parsed[1], type });
  }

  return fields.length > 0 ? fields : undefined;
}

export async function generateController(input: {
  context: string;
  name: string;
  fields?: FieldSpec[];
  isPublic?: boolean;
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const api = requireApi(project.data.data.config, 'make:controller');
  if (!api.success) {
    return fail(api.data.message);
  }

  const { root, config } = project.data.data;
  const inferred =
    input.fields ?? fieldsFromDomainTypes(root, toPascalCase(input.name));
  const fields = inferred ?? defaultFields();
  const { names, props } = buildApiProps(config, input.context, input.name, fields, {
    isPublic: input.isPublic,
  });

  const entityPath = path.join(
    root,
    `${names.sourceDir}/domain/modules/entities/${names.kebab}.entity.ts`,
  );
  if (!fs.existsSync(entityPath)) {
    const model = await generateModel({
      context: input.context,
      name: input.name,
      fields,
      cwd: input.cwd,
    });
    if (!model.success) {
      return model;
    }
  }

  const isRest = (config.protocol ?? 'rest') === 'rest';

  const generation = await runApiGeneration({
    projectRoot: root,
    message: `Generated controller ${names.pascal}.`,
    updateConfig: (current) => ensureContextListed(current, names.contextKebab),
    actions: isRest
      ? [
          fileAction(
            'make/controller/controller.ts.ejs',
            `${names.sourceDir}/infra/presentation/${names.kebab}.controller.ts`,
            props,
            {
              template: 'make/controller/controller.test.ts.ejs',
              target: `${names.testDir}/infra/presentation/${names.kebab}.controller.test.ts`,
            },
          ),
          fileAction(
            'make/controller/routes.ts.ejs',
            `${names.sourceDir}/infra/presentation/${names.kebab}.routes.ts`,
            props,
          ),
        ]
      : [
          fileAction(
            'make/controller/resolver.ts.ejs',
            `${names.sourceDir}/infra/presentation/${names.kebab}.resolver.ts`,
            props,
            {
              template: 'make/controller/resolver.test.ts.ejs',
              target: `${names.testDir}/infra/presentation/${names.kebab}.resolver.test.ts`,
            },
          ),
        ],
    after: () => {
      if (isRest) {
        const routes = ensureRestRoute(root, names);
        if (!routes.success) {
          return routes;
        }
      } else {
        const schema = ensureGraphqlSchema(root, names, props.fields);
        if (!schema.success) {
          return schema;
        }
      }

      const contextContainer = rebuildContextContainer(root, names);
      if (!contextContainer.success) {
        return contextContainer;
      }

      const rootContainer = rebuildRootContainer(root);
      if (!rootContainer.success) {
        return rootContainer;
      }

      return ok('Controller wiring completed.');
    },
  });

  if (!generation.success) {
    return generation;
  }

  if (!isRest) {
    return generation;
  }

  const presentationValidator = await generatePresentationValidator({
    context: input.context,
    name: input.name,
    fields,
    command: 'make:controller',
    cwd: input.cwd,
  });
  if (!presentationValidator.success) {
    return presentationValidator;
  }

  const files = [
    ...(generation.data.data?.files ?? []),
    ...(presentationValidator.data.data?.files ?? []),
  ];

  return ok(`Generated controller ${names.pascal}.`, { files });
}
