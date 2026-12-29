import { type FieldSpec } from '../../parsers/fields';
import { toCamelCase, toPascalCase } from '../../naming';

export interface MappedField {
  name: string;
  camel: string;
  pascal: string;
  type: FieldSpec['type'];
  relation?: string;
  tsType: string;
  prismaType: string;
  prismaLine: string;
  zod: string;
  sampleLiteral: string;
  isOptional: boolean;
}

function prismaScalar(type: FieldSpec['type'], mongodb: boolean): string {
  switch (type) {
    case 'string':
    case 'uuid':
    case 'relation':
      return 'String';
    case 'number':
      return 'Float';
    case 'boolean':
      return 'Boolean';
    case 'date':
      return 'DateTime';
    case 'json':
      return mongodb ? 'Json' : 'Json';
  }
}

function tsScalar(type: FieldSpec['type']): string {
  switch (type) {
    case 'string':
    case 'uuid':
    case 'relation':
      return 'string';
    case 'number':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'date':
      return 'string';
    case 'json':
      return 'unknown';
  }
}

function zodExpr(type: FieldSpec['type']): string {
  switch (type) {
    case 'string':
      return 'z.string().min(1)';
    case 'uuid':
    case 'relation':
      return 'z.string().min(1)';
    case 'number':
      return 'z.number()';
    case 'boolean':
      return 'z.boolean()';
    case 'date':
      return 'z.string().min(1)';
    case 'json':
      return 'z.unknown()';
  }
}

function sampleLiteral(type: FieldSpec['type']): string {
  switch (type) {
    case 'string':
      return "'alpha'";
    case 'uuid':
    case 'relation':
      return "'id-1'";
    case 'number':
      return '1';
    case 'boolean':
      return 'true';
    case 'date':
      return "'2026-01-01T00:00:00.000Z'";
    case 'json':
      return '{}';
  }
}

export function mapField(field: FieldSpec, mongodb: boolean): MappedField {
  const camel = toCamelCase(field.name);
  const prismaName = field.type === 'relation' ? `${camel}Id` : camel;
  const prismaType = prismaScalar(field.type, mongodb);

  return {
    name: field.name,
    camel: field.type === 'relation' ? `${camel}Id` : camel,
    pascal: toPascalCase(field.name),
    type: field.type,
    relation: field.relation,
    tsType: tsScalar(field.type),
    prismaType,
    prismaLine: `  ${prismaName} ${prismaType}`,
    zod: zodExpr(field.type),
    sampleLiteral: sampleLiteral(field.type),
    isOptional: false,
  };
}

export function mapFields(fields: FieldSpec[], mongodb: boolean): MappedField[] {
  return fields.map((field) => mapField(field, mongodb));
}

export function defaultFields(): FieldSpec[] {
  return [{ name: 'name', type: 'string' }];
}

export function sampleRecordLiteral(fields: MappedField[]): string {
  const entries = [
    "id: '1'",
    ...fields.map((field) => `${field.camel}: ${field.sampleLiteral}`),
  ];
  return `{ ${entries.join(', ')} }`;
}
