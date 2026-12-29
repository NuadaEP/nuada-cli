import fs from 'node:fs';
import path from 'node:path';

import { type ContextFieldSpec } from '../parsers/context-fields';
import { type FieldType } from '../parsers/fields';
import { fail, ok, type Processor } from '../shared/domain';

export interface ResolvedContextField {
  name: string;
  tsType: string;
  zod: string;
  defaultValue: string;
  ref?: string;
}

export interface ExistingTypeRef {
  name: string;
  importFrom: string;
  sdkImport: string;
}

const EXPORT_TYPE_PATTERN =
  /export\s+(?:interface|type|class)\s+([A-Za-z][A-Za-z0-9]*)/g;
const REEXPORT_TYPE_PATTERN = /export\s+type\s+\{([^}]+)\}/g;

function scalarTsType(type: FieldType): string {
  switch (type) {
    case 'number':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'json':
      return 'unknown';
    default:
      return 'string';
  }
}

function scalarZod(type: FieldType): string {
  switch (type) {
    case 'number':
      return 'z.number()';
    case 'boolean':
      return 'z.boolean()';
    case 'uuid':
      return 'z.string()';
    case 'json':
      return 'z.unknown()';
    default:
      return 'z.string()';
  }
}

function scalarDefault(type: FieldType): string {
  switch (type) {
    case 'number':
      return '0';
    case 'boolean':
      return 'false';
    case 'json':
      return 'null';
    default:
      return "''";
  }
}

function collectExportedTypes(source: string): Set<string> {
  const names = new Set<string>();

  for (const match of source.matchAll(EXPORT_TYPE_PATTERN)) {
    if (match[1]) {
      names.add(match[1]);
    }
  }

  for (const match of source.matchAll(REEXPORT_TYPE_PATTERN)) {
    const body = match[1] ?? '';
    for (const part of body.split(',')) {
      const token = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
        ?.trim();
      if (token) {
        names.add(token);
      }
    }
  }

  return names;
}

function readPackageTypeFiles(
  projectRoot: string,
  relativeDir: string,
): Map<string, string> {
  const dir = path.join(projectRoot, relativeDir);
  const names = new Map<string, string>();

  if (!fs.existsSync(dir)) {
    return names;
  }

  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.ts'));
  for (const file of files) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8');
    for (const name of collectExportedTypes(source)) {
      if (!names.has(name)) {
        names.set(name, file.replace(/\.ts$/, ''));
      }
    }
  }

  return names;
}

export function findExistingType(
  projectRoot: string,
  typeName: string,
  scope: string,
): Processor<ExistingTypeRef> {
  const domainTypes = readPackageTypeFiles(projectRoot, 'packages/domain-types/src');
  const sdkTypes = readPackageTypeFiles(projectRoot, 'packages/sdk/src');
  const sdkFile = sdkTypes.get(typeName);

  if (sdkFile || domainTypes.has(typeName)) {
    return ok('Existing type found.', {
      name: typeName,
      importFrom: `${scope}/sdk`,
      sdkImport:
        sdkFile && sdkFile !== 'index'
          ? `./${sdkFile}`
          : domainTypes.has(typeName)
            ? `${scope}/domain-types`
            : `${scope}/sdk`,
    });
  }

  return fail(
    `Type "${typeName}" was not found in packages/domain-types or packages/sdk.`,
  );
}

export function resolveContextFields(
  projectRoot: string,
  fields: ContextFieldSpec[],
  scope: string,
): Processor<ResolvedContextField[]> {
  const resolved: ResolvedContextField[] = [];

  for (const field of fields) {
    if (field.type === 'ref' && field.ref) {
      const existing = findExistingType(projectRoot, field.ref, scope);
      if (!existing.success) {
        return fail(existing.data.message);
      }

      resolved.push({
        name: field.name,
        tsType: `${field.ref} | null`,
        zod: 'z.unknown()',
        defaultValue: 'null',
        ref: field.ref,
      });
      continue;
    }

    if (field.type === 'ref') {
      return fail(`Field "${field.name}" is missing a type reference.`);
    }

    resolved.push({
      name: field.name,
      tsType: scalarTsType(field.type),
      zod: scalarZod(field.type),
      defaultValue: scalarDefault(field.type),
    });
  }

  return ok('Context fields resolved.', resolved);
}

export function referencedImports(
  projectRoot: string,
  fields: ResolvedContextField[],
  scope: string,
): Processor<ExistingTypeRef[]> {
  const refs = new Map<string, ExistingTypeRef>();

  for (const field of fields) {
    if (!field.ref) {
      continue;
    }

    const existing = findExistingType(projectRoot, field.ref, scope);
    if (!existing.success || !existing.data.data) {
      return fail(existing.data.message);
    }
    refs.set(existing.data.data.name, existing.data.data);
  }

  return ok('Referenced types resolved.', [...refs.values()]);
}
