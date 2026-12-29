import { type NuadaConfig } from '../../config';
import { type FieldSpec } from '../../parsers/fields';
import { buildTemplateProps, type TemplateProps } from '../template-props';
import { mapFields, type MappedField } from './fields';
import { artifactNames, relativeImport, type ArtifactNames } from './names';

export interface ApiGeneratorProps extends TemplateProps {
  context: string;
  contextKebab: string;
  contextPascal: string;
  contextCamel: string;
  artifact: string;
  kebab: string;
  pascal: string;
  camel: string;
  pluralKebab: string;
  pluralPascal: string;
  prismaModel: string;
  prismaDelegate: string;
  fields: MappedField[];
  isPublic: boolean;
  isAggregate: boolean;
  domainBase: 'Entity' | 'Aggregate';
  domainClass: string;
  domainFolder: 'entities' | 'aggregates';
  domainFileSuffix: 'entity' | 'aggregate';
  domainModulePath: string;
  domainRepositoryImport: string;
  mapperFnName: string;
  sampleRecord: string;
  sampleCreateInput: string;
  entityImportFromTest: string;
  entityImportFromControllerTest: string;
  entityImportFromResolverTest: string;
  entityImportFromUsecaseTest: string;
  entityImportFromRepositoryTest: string;
  presentationValidatorImportFromTest: string;
  mapperImportFromTest: string;
  repositoryImportFromTest: string;
  usecaseImportFromTest: string;
  controllerImportFromTest: string;
  resolverImportFromTest: string;
  inMemoryImportFromUsecaseTest: string;
  inMemoryImportFromControllerTest: string;
}

export function buildApiProps(
  config: NuadaConfig,
  context: string,
  name: string,
  fields: FieldSpec[],
  extras: { isPublic?: boolean; isAggregate?: boolean } = {},
): { names: ArtifactNames; props: ApiGeneratorProps } {
  const names = artifactNames(context, name);
  const mapped = mapFields(fields, config.database === 'mongodb');
  const base = buildTemplateProps(config);
  const isAggregate = Boolean(extras.isAggregate);
  const domainFolder = isAggregate ? 'aggregates' : 'entities';
  const domainFileSuffix = isAggregate ? 'aggregate' : 'entity';
  const domainBase = isAggregate ? 'Aggregate' : 'Entity';
  const domainClass = `${names.pascal}${domainBase}`;

  const entityPath = `${names.sourceDir}/domain/modules/${domainFolder}/${names.kebab}.${domainFileSuffix}.ts`;
  const mapperPath = `${names.sourceDir}/infra/mappers/${names.kebab}.mapper.ts`;
  const repositoryPath = `${names.sourceDir}/domain/repositories/${names.kebab}.repository.ts`;
  const usecasePath = `${names.sourceDir}/application/usecases/list-${names.pluralKebab}.usecase.ts`;
  const controllerPath = `${names.sourceDir}/infra/presentation/${names.kebab}.controller.ts`;
  const resolverPath = `${names.sourceDir}/infra/presentation/${names.kebab}.resolver.ts`;
  const inMemoryPath = `${names.testDir}/in-memory-${names.kebab}.repository.ts`;

  const entityTest = `${names.testDir}/domain/modules/${domainFolder}/${names.kebab}.${domainFileSuffix}.test.ts`;
  const mapperTest = `${names.testDir}/infra/mappers/${names.kebab}.mapper.test.ts`;
  const repositoryTest = `${names.testDir}/infra/repositories/${names.kebab}.repository.test.ts`;
  const usecaseTest = `${names.testDir}/application/usecases/list-${names.pluralKebab}.usecase.test.ts`;
  const controllerTest = `${names.testDir}/infra/presentation/${names.kebab}.controller.test.ts`;
  const resolverTest = `${names.testDir}/infra/presentation/${names.kebab}.resolver.test.ts`;
  const presentationValidatorPath = `${names.sourceDir}/infra/presentation/validators/${names.kebab}.validator.ts`;
  const presentationValidatorTest = `${names.testDir}/infra/presentation/validators/${names.kebab}.validator.test.ts`;

  const props: ApiGeneratorProps = {
    ...base,
    context: names.context,
    contextKebab: names.contextKebab,
    contextPascal: names.contextPascal,
    contextCamel: names.contextCamel,
    artifact: names.name,
    kebab: names.kebab,
    pascal: names.pascal,
    camel: names.camel,
    pluralKebab: names.pluralKebab,
    pluralPascal: names.pluralPascal,
    prismaModel: names.prismaModel,
    prismaDelegate: names.prismaDelegate,
    fields: mapped,
    isPublic: Boolean(extras.isPublic),
    isAggregate,
    domainBase,
    domainClass,
    domainFolder,
    domainFileSuffix,
    domainModulePath: `domain/modules/${domainFolder}/${names.kebab}.${domainFileSuffix}`,
    domainRepositoryImport: `../modules/${domainFolder}/${names.kebab}.${domainFileSuffix}`,
    mapperFnName: `to${domainClass}`,
    sampleRecord: `{ id: '1', ${mapped.map((field) => `${field.camel}: ${field.sampleLiteral}`).join(', ')} }`,
    sampleCreateInput: `{ ${mapped.map((field) => `${field.camel}: ${field.sampleLiteral}`).join(', ')} }`,
    entityImportFromTest: relativeImport(entityTest, entityPath),
    entityImportFromControllerTest: relativeImport(controllerTest, entityPath),
    entityImportFromResolverTest: relativeImport(resolverTest, entityPath),
    entityImportFromUsecaseTest: relativeImport(usecaseTest, entityPath),
    entityImportFromRepositoryTest: relativeImport(repositoryTest, entityPath),
    presentationValidatorImportFromTest: relativeImport(
      presentationValidatorTest,
      presentationValidatorPath,
    ),
    mapperImportFromTest: relativeImport(mapperTest, mapperPath),
    repositoryImportFromTest: relativeImport(repositoryTest, repositoryPath),
    usecaseImportFromTest: relativeImport(usecaseTest, usecasePath),
    controllerImportFromTest: relativeImport(controllerTest, controllerPath),
    resolverImportFromTest: relativeImport(resolverTest, resolverPath),
    inMemoryImportFromUsecaseTest: relativeImport(usecaseTest, inMemoryPath),
    inMemoryImportFromControllerTest: relativeImport(controllerTest, inMemoryPath),
  };

  return { names, props };
}
