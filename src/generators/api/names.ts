import {
  contextSourceDir,
  contextTestDir,
  toCamelCase,
  toKebabCase,
  toPascalCase,
} from '../../naming';

export interface ArtifactNames {
  context: string;
  contextKebab: string;
  contextPascal: string;
  contextCamel: string;
  name: string;
  kebab: string;
  pascal: string;
  camel: string;
  pluralKebab: string;
  pluralPascal: string;
  prismaModel: string;
  prismaDelegate: string;
  sourceDir: string;
  testDir: string;
}

export function pluralize(value: string): string {
  const kebab = toKebabCase(value);
  if (kebab.endsWith('s')) {
    return kebab;
  }
  if (kebab.endsWith('y') && kebab.length > 1 && !/[aeiou]y$/.test(kebab)) {
    return `${kebab.slice(0, -1)}ies`;
  }
  return `${kebab}s`;
}

export function artifactNames(context: string, name: string): ArtifactNames {
  const contextKebab = toKebabCase(context);
  const kebab = toKebabCase(name);
  const pluralKebab = pluralize(name);

  return {
    context,
    contextKebab,
    contextPascal: toPascalCase(context),
    contextCamel: toCamelCase(context),
    name,
    kebab,
    pascal: toPascalCase(name),
    camel: toCamelCase(name),
    pluralKebab,
    pluralPascal: toPascalCase(pluralKebab),
    prismaModel: toPascalCase(name),
    prismaDelegate: toCamelCase(name),
    sourceDir: contextSourceDir(context),
    testDir: contextTestDir(context),
  };
}

export function relativeImport(fromFile: string, toFile: string): string {
  const fromParts = fromFile.replace(/\\/g, '/').split('/');
  fromParts.pop();
  const toParts = toFile.replace(/\\/g, '/').replace(/\.ts$/, '').split('/');

  while (fromParts.length > 0 && toParts.length > 0 && fromParts[0] === toParts[0]) {
    fromParts.shift();
    toParts.shift();
  }

  const prefix = fromParts.length === 0 ? './' : '../'.repeat(fromParts.length);
  return `${prefix}${toParts.join('/')}`;
}
