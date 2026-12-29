import { type FieldSpec } from '../../parsers/fields';
import { fail, ok, type Processor } from '../../shared/domain';
import { usesPrisma6 } from '../prisma';
import { buildApiProps } from './props';
import { loadProject, requireApi } from './project';
import { fileAction, runApiGeneration } from './run';
import {
  ensureContextListed,
  ensureDomainType,
  ensurePrismaModel,
  migrationFolder,
  migrationSql,
  rebuildContextContainer,
  rebuildRootContainer,
} from './wire';
import { writeProjectFile } from './patch';

export async function generateModel(input: {
  context: string;
  name: string;
  fields: FieldSpec[];
  isAggregate?: boolean;
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const api = requireApi(project.data.data.config, 'make:model');
  if (!api.success) {
    return fail(api.data.message);
  }

  const { root, config } = project.data.data;
  const { names, props } = buildApiProps(
    config,
    input.context,
    input.name,
    input.fields,
    { isAggregate: input.isAggregate },
  );
  const mongodb = config.database ? usesPrisma6(config.database) : false;

  return runApiGeneration({
    projectRoot: root,
    message: `Generated model ${props.domainClass}.`,
    updateConfig: (current) => ensureContextListed(current, names.contextKebab),
    actions: [
      fileAction(
        'make/model/domain-module.ts.ejs',
        `${names.sourceDir}/${props.domainModulePath}.ts`,
        props,
        {
          template: 'make/model/entity.test.ts.ejs',
          target: `${names.testDir}/${props.domainModulePath}.test.ts`,
        },
      ),
      fileAction(
        'make/model/mapper.ts.ejs',
        `${names.sourceDir}/infra/mappers/${names.kebab}.mapper.ts`,
        props,
        {
          template: 'make/model/mapper.test.ts.ejs',
          target: `${names.testDir}/infra/mappers/${names.kebab}.mapper.test.ts`,
        },
      ),
      fileAction(
        'make/model/repository.ts.ejs',
        `${names.sourceDir}/domain/repositories/${names.kebab}.repository.ts`,
        props,
      ),
      fileAction(
        'make/model/prisma.repository.ts.ejs',
        `${names.sourceDir}/infra/repositories/prisma-${names.kebab}.repository.ts`,
        props,
      ),
      fileAction(
        'make/model/in-memory.repository.ts.ejs',
        `${names.testDir}/in-memory-${names.kebab}.repository.ts`,
        props,
        {
          template: 'make/model/repository.test.ts.ejs',
          target: `${names.testDir}/infra/repositories/${names.kebab}.repository.test.ts`,
        },
      ),
      fileAction(
        'make/model/list.usecase.ts.ejs',
        `${names.sourceDir}/application/usecases/list-${names.pluralKebab}.usecase.ts`,
        props,
        {
          template: 'make/model/list.usecase.test.ts.ejs',
          target: `${names.testDir}/application/usecases/list-${names.pluralKebab}.usecase.test.ts`,
        },
      ),
      fileAction(
        'make/model/create.usecase.ts.ejs',
        `${names.sourceDir}/application/usecases/create-${names.kebab}.usecase.ts`,
        props,
        {
          template: 'make/model/create.usecase.test.ts.ejs',
          target: `${names.testDir}/application/usecases/create-${names.kebab}.usecase.test.ts`,
        },
      ),
      fileAction(
        'make/model/entity.contract.test.ts.ejs',
        `${names.testDir}/contracts/${names.kebab}.entity.contract.test.ts`,
        props,
      ),
      fileAction(
        'make/model/repository.contract.test.ts.ejs',
        `${names.testDir}/contracts/${names.kebab}.repository.contract.test.ts`,
        props,
      ),
      fileAction(
        'make/model/usecase.contract.test.ts.ejs',
        `${names.testDir}/contracts/${names.kebab}.usecase.contract.test.ts`,
        props,
      ),
    ],
    after: () => {
      const prisma = ensurePrismaModel(
        root,
        names,
        props.fields.map((field) => field.prismaLine),
        mongodb,
      );
      if (!prisma.success) {
        return prisma;
      }

      const types = ensureDomainType(root, names, props.fields);
      if (!types.success) {
        return types;
      }

      const migration = writeProjectFile(
        root,
        `${migrationFolder(names)}/migration.sql`,
        migrationSql(names, props.fields, mongodb),
      );
      if (!migration.success) {
        return migration;
      }

      const contextContainer = rebuildContextContainer(root, names);
      if (!contextContainer.success) {
        return contextContainer;
      }

      const rootContainer = rebuildRootContainer(root);
      if (!rootContainer.success) {
        return rootContainer;
      }

      return ok('Model wiring completed.');
    },
  });
}
