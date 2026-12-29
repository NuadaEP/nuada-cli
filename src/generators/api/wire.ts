import { type NuadaConfig } from '../../config';
import { toKebabCase, toPascalCase } from '../../naming';
import { fail, ok, type Processor } from '../../shared/domain';
import { type ArtifactNames } from './names';
import {
  ensureContains,
  listDirectories,
  listFiles,
  readProjectFile,
  writeProjectFile,
} from './patch';

export function prismaModelBlock(
  names: ArtifactNames,
  fieldLines: string[],
  mongodb: boolean,
): string {
  const idLine = mongodb
    ? '  id        String   @id @default(auto()) @map("_id") @db.ObjectId'
    : '  id        String   @id @default(uuid())';

  return [
    '',
    `model ${names.prismaModel} {`,
    idLine,
    ...fieldLines,
    '  createdAt DateTime @default(now())',
    '}',
    '',
  ].join('\n');
}

export function ensurePrismaModel(
  projectRoot: string,
  names: ArtifactNames,
  fieldLines: string[],
  mongodb: boolean,
): Processor<string> {
  const schemaPath = 'packages/database/prisma/schema.prisma';
  const current = readProjectFile(projectRoot, schemaPath);
  if (current === undefined) {
    return fail('Missing Prisma schema. Generate the API with nuada new first.');
  }

  if (current.includes(`model ${names.prismaModel} {`)) {
    return ok('Prisma model already present.', schemaPath);
  }

  return writeProjectFile(
    projectRoot,
    schemaPath,
    `${current.trimEnd()}\n${prismaModelBlock(names, fieldLines, mongodb)}`,
  );
}

export function ensureDomainType(
  projectRoot: string,
  names: ArtifactNames,
  fields: Array<{ camel: string; tsType: string }>,
): Processor<string> {
  const indexPath = 'packages/domain-types/src/index.ts';
  const recordName = `${names.pascal}Record`;
  const body = [
    '',
    `export interface ${recordName} {`,
    '  id: string;',
    ...fields.map((field) => `  ${field.camel}: ${field.tsType};`),
    '}',
    '',
  ].join('\n');

  return ensureContains(projectRoot, indexPath, `export interface ${recordName}`, body);
}

export function ensureSdkExport(
  projectRoot: string,
  moduleName: string,
): Processor<string> {
  return ensureContains(
    projectRoot,
    'packages/sdk/src/index.ts',
    `export * from './${moduleName}';`,
    `export * from './${moduleName}';\n`,
  );
}

export function ensureContextListed(config: NuadaConfig, context: string): NuadaConfig {
  const kebab = toKebabCase(context);
  if (config.contexts.includes(kebab) || config.contexts.includes(context)) {
    return config;
  }

  return {
    ...config,
    contexts: [...config.contexts, kebab],
  };
}

export function rebuildRootContainer(projectRoot: string): Processor<string> {
  const unique = listDirectories(projectRoot, 'apps/api/src/context').filter((entry) =>
    Boolean(
      readProjectFile(
        projectRoot,
        `apps/api/src/context/${entry}/${toKebabCase(entry)}.container.ts`,
      ),
    ),
  );
  const imports = unique.map((context) => {
    const kebab = toKebabCase(context);
    const pascal = toPascalCase(context);
    return `import { register${pascal}Context } from '../../context/${kebab}/${kebab}.container';`;
  });
  const calls = unique.map((context) => `  register${toPascalCase(context)}Context();`);

  const contents = `${imports.join('\n')}\n\nexport function registerContainer(): void {\n${calls.join('\n')}\n}\n`;
  return writeProjectFile(projectRoot, 'apps/api/src/shared/di/container.ts', contents);
}

export function rebuildContextContainer(
  projectRoot: string,
  names: ArtifactNames,
): Processor<string> {
  const sourceDir = names.sourceDir;
  const repositories = listFiles(
    projectRoot,
    `${sourceDir}/infra/repositories`,
    '.repository.ts',
  );
  const usecases = listFiles(
    projectRoot,
    `${sourceDir}/application/usecases`,
    '.usecase.ts',
  );
  const controllers = listFiles(
    projectRoot,
    `${sourceDir}/infra/presentation`,
    '.controller.ts',
  );
  const resolvers = listFiles(
    projectRoot,
    `${sourceDir}/infra/presentation`,
    '.resolver.ts',
  );
  const adapters = listFiles(projectRoot, `${sourceDir}/infra/adapters`, '.adapter.ts');

  const imports: string[] = [
    "import 'reflect-metadata';",
    "import { container } from 'tsyringe';",
    '',
  ];
  const registrations: string[] = [];

  for (const file of repositories) {
    const base = file.replace(/\.ts$/, '');
    const pascal = toPascalCase(
      base.replace(/^prisma-/, '').replace(/\.repository$/, ''),
    );
    const className = `Prisma${pascal}Repository`;
    imports.push(`import { ${className} } from './infra/repositories/${base}';`);
    registrations.push(
      `  container.register('${pascal}Repository', { useClass: ${className} });`,
    );
  }

  for (const file of usecases) {
    const base = file.replace(/\.ts$/, '');
    const className = `${toPascalCase(base.replace(/\.usecase$/, ''))}UseCase`;
    imports.push(`import { ${className} } from './application/usecases/${base}';`);
    registrations.push(
      `  container.register(${className}, { useClass: ${className} });`,
    );
  }

  for (const file of controllers) {
    const base = file.replace(/\.ts$/, '');
    const className = `${toPascalCase(base.replace(/\.controller$/, ''))}Controller`;
    imports.push(`import { ${className} } from './infra/presentation/${base}';`);
    registrations.push(
      `  container.register(${className}, { useClass: ${className} });`,
    );
  }

  for (const file of resolvers) {
    const base = file.replace(/\.ts$/, '');
    const className = `${toPascalCase(base.replace(/\.resolver$/, ''))}Resolver`;
    imports.push(`import { ${className} } from './infra/presentation/${base}';`);
    registrations.push(
      `  container.register(${className}, { useClass: ${className} });`,
    );
  }

  for (const file of adapters) {
    const base = file.replace(/\.ts$/, '');
    const className = `${toPascalCase(base.replace(/\.adapter$/, ''))}Adapter`;
    imports.push(`import { ${className} } from './infra/adapters/${base}';`);
    registrations.push(
      `  container.register(${className}, { useClass: ${className} });`,
    );
  }

  const contents = `${imports.join('\n')}\nexport function register${names.contextPascal}Context(): void {\n${registrations.join('\n')}\n}\n`;
  return writeProjectFile(
    projectRoot,
    `${sourceDir}/${names.contextKebab}.container.ts`,
    contents,
  );
}

export function ensureRestRoute(
  projectRoot: string,
  names: ArtifactNames,
): Processor<string> {
  const appPath = 'apps/api/src/app.ts';
  const current = readProjectFile(projectRoot, appPath);
  if (current === undefined) {
    return fail('Missing apps/api/src/app.ts.');
  }

  const importLine = `import { ${names.camel}Routes } from './context/${names.contextKebab}/infra/presentation/${names.kebab}.routes';`;
  const useLine = `  app.use(${names.camel}Routes);`;

  let next = current;
  if (!next.includes(importLine)) {
    next = next.replace(
      "import { registerContainer } from './shared/di/container';",
      `import { registerContainer } from './shared/di/container';\n${importLine}`,
    );
  }

  if (!next.includes(useLine)) {
    if (next.includes('  app.use(sampleRoutes);')) {
      next = next.replace(
        '  app.use(sampleRoutes);',
        `  app.use(sampleRoutes);\n${useLine}`,
      );
    } else if (next.includes('  app.use(authMiddleware);')) {
      next = next.replace(
        '  app.use(authMiddleware);',
        `  app.use(authMiddleware);\n${useLine}`,
      );
    } else {
      next = `${next.trimEnd()}\n${useLine}\n`;
    }
  }

  return writeProjectFile(projectRoot, appPath, next);
}

export function ensureSessionRoutes(projectRoot: string): Processor<string> {
  const appPath = 'apps/api/src/app.ts';
  const current = readProjectFile(projectRoot, appPath);
  if (current === undefined) {
    return fail('Missing apps/api/src/app.ts.');
  }

  const importLine =
    "import { sessionRoutes } from './context/auth/infra/presentation/session.routes';";
  const useLine = '  app.use(sessionRoutes);';
  let next = current;

  if (!next.includes(importLine)) {
    next = next.replace(
      "import { registerContainer } from './shared/di/container';",
      `import { registerContainer } from './shared/di/container';\n${importLine}`,
    );
  }

  if (!next.includes(useLine)) {
    next = next.replace(
      '  app.use(authMiddleware);',
      `${useLine}\n  app.use(authMiddleware);`,
    );
  }

  return writeProjectFile(projectRoot, appPath, next);
}

export function ensureGraphqlSchema(
  projectRoot: string,
  names: ArtifactNames,
  fields: Array<{ camel: string; tsType: string }>,
): Processor<string> {
  const schemaPath = 'apps/api/src/shared/http/graphql-schema.ts';
  const current = readProjectFile(projectRoot, schemaPath);
  if (current === undefined) {
    return fail('Missing GraphQL schema.');
  }

  if (current.includes(`${names.pluralKebab}:`)) {
    return ok('GraphQL fields already present.', schemaPath);
  }

  const gqlFields = [
    '      id: ID!',
    ...fields.map((field) => `      ${field.camel}: ${graphqlType(field.tsType)}`),
  ].join('\n');
  const typeBlock = `    type ${names.pascal} {\n${gqlFields}\n    }\n`;

  let next = current;
  if (!next.includes(`import { ${names.pascal}Resolver }`)) {
    next = next.replace(
      "import { container } from 'tsyringe';",
      `import { container } from 'tsyringe';\n\nimport { ${names.pascal}Resolver } from '../../context/${names.contextKebab}/infra/presentation/${names.kebab}.resolver';`,
    );
  }

  next = next.replace('    type Query {', `${typeBlock}\n    type Query {`);
  next = next.replace(
    '    type Query {\n',
    `    type Query {\n      ${names.pluralKebab}: [${names.pascal}!]!\n      ${names.camel}(id: ID!): ${names.pascal}\n`,
  );

  if (!next.includes('    Mutation {') && next.includes('  resolvers: {')) {
    next = next.replace(
      '    }\n  `,\n  resolvers: {',
      `    }\n\n    type Mutation {\n      create${names.pascal}(input: ${names.pascal}Input!): ${names.pascal}!\n    }\n\n    input ${names.pascal}Input {\n${fields.map((field) => `      ${field.camel}: ${graphqlType(field.tsType)}`).join('\n')}\n    }\n  \`,\n  resolvers: {`,
    );
  }

  next = next.replace(
    '    Query: {\n',
    `    Query: {\n      ${names.pluralKebab}: () => container.resolve(${names.pascal}Resolver).list(),\n      ${names.camel}: (_parent: unknown, args: { id: string }) => container.resolve(${names.pascal}Resolver).get(args.id),\n`,
  );

  if (!next.includes('    Mutation: {')) {
    next = next.replace(
      '  resolvers: {\n',
      `  resolvers: {\n    Mutation: {\n      create${names.pascal}: (_parent: unknown, args: { input: Record<string, unknown> }) => container.resolve(${names.pascal}Resolver).create(args.input),\n    },\n`,
    );
  } else {
    next = next.replace(
      '    Mutation: {\n',
      `    Mutation: {\n      create${names.pascal}: (_parent: unknown, args: { input: Record<string, unknown> }) => container.resolve(${names.pascal}Resolver).create(args.input),\n`,
    );
  }

  return writeProjectFile(projectRoot, schemaPath, next);
}

function graphqlType(tsType: string): string {
  switch (tsType) {
    case 'number':
      return 'Float!';
    case 'boolean':
      return 'Boolean!';
    default:
      return 'String!';
  }
}

export function migrationSql(
  names: ArtifactNames,
  fields: Array<{ camel: string; prismaType: string }>,
  mongodb: boolean,
): string {
  if (mongodb) {
    return `// MongoDB collections are created by Prisma on first write.\n// Model: ${names.prismaModel}\n`;
  }

  const columns = [
    '  id TEXT PRIMARY KEY',
    ...fields.map((field) => `  ${field.camel} ${sqlType(field.prismaType)} NOT NULL`),
    '  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP',
  ];

  return `CREATE TABLE "${names.prismaModel}" (\n${columns.join(',\n')}\n);\n`;
}

function sqlType(prismaType: string): string {
  switch (prismaType) {
    case 'Float':
      return 'REAL';
    case 'Boolean':
      return 'BOOLEAN';
    case 'DateTime':
      return 'DATETIME';
    case 'Json':
      return 'TEXT';
    default:
      return 'TEXT';
  }
}

export function migrationFolder(names: ArtifactNames): string {
  return `packages/database/prisma/migrations/20260101000000_create_${names.kebab}`;
}
