import { fail, ok, type Processor } from '../shared/domain';

export const FIELD_TYPES = [
  'string',
  'number',
  'boolean',
  'date',
  'uuid',
  'json',
  'relation',
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export interface FieldSpec {
  name: string;
  type: FieldType;
  relation?: string;
}

function isFieldType(value: string): value is FieldType {
  return (FIELD_TYPES as readonly string[]).includes(value);
}

export function parseFieldSpec(input: string): Processor<FieldSpec> {
  const [rawName, rawType] = input.split(':');

  if (!rawName || !rawType) {
    return fail(`Invalid field "${input}". Use field:type.`);
  }

  const name = rawName.trim();
  const typeToken = rawType.trim().toLowerCase();

  if (typeToken.startsWith('relation=')) {
    const relation = typeToken.slice('relation='.length);
    if (!relation) {
      return fail(`Relation field "${name}" is missing a target.`);
    }

    return ok('Field parsed.', { name, type: 'relation', relation });
  }

  if (typeToken === 'relation') {
    return fail(`Relation field "${name}" must be relation=<target>.`);
  }

  if (!isFieldType(typeToken)) {
    return fail(
      `Unknown type "${rawType}" for field "${name}". Valid types: ${FIELD_TYPES.join(', ')}.`,
    );
  }

  return ok('Field parsed.', { name, type: typeToken });
}

export function parseFieldSpecs(inputs: string[]): Processor<FieldSpec[]> {
  if (inputs.length === 0) {
    return fail('At least one field:type pair is required.');
  }

  const fields: FieldSpec[] = [];

  for (const input of inputs) {
    const parsed = parseFieldSpec(input);
    if (!parsed.success || !parsed.data.data) {
      return fail(parsed.data.message);
    }
    fields.push(parsed.data.data);
  }

  return ok('Fields parsed.', fields);
}
