import { fail, ok, type Processor } from '../shared/domain';
import { FIELD_TYPES, type FieldType, parseFieldSpec } from './fields';

export interface ContextFieldSpec {
  name: string;
  type: FieldType | 'ref';
  relation?: string;
  ref?: string;
}

const TYPE_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9]*$/;

export function isTypeName(value: string): boolean {
  return TYPE_NAME_PATTERN.test(value);
}

export function parseContextFieldSpec(input: string): Processor<ContextFieldSpec> {
  const [rawName, rawType] = input.split(':');

  if (!rawName || !rawType) {
    return fail(`Invalid field "${input}". Use field:type.`);
  }

  const name = rawName.trim();
  const typeToken = rawType.trim();
  const lowered = typeToken.toLowerCase();

  if (!TYPE_NAME_PATTERN.test(name)) {
    return fail(
      `Invalid field name "${name}". Use letters and numbers, starting with a letter.`,
    );
  }

  if (
    (FIELD_TYPES as readonly string[]).includes(lowered) ||
    lowered.startsWith('relation=') ||
    lowered === 'relation'
  ) {
    const parsed = parseFieldSpec(input);
    if (!parsed.success || !parsed.data.data) {
      return fail(parsed.data.message);
    }
    return ok('Field parsed.', parsed.data.data);
  }

  if (!isTypeName(typeToken)) {
    return fail(
      `Unknown type "${rawType}" for field "${name}". Use a Nuada field type or an existing type name.`,
    );
  }

  return ok('Field parsed.', {
    name,
    type: 'ref',
    ref: typeToken,
  });
}

export function parseContextFieldSpecs(
  inputs: string[],
): Processor<ContextFieldSpec[]> {
  const fields: ContextFieldSpec[] = [];

  for (const input of inputs) {
    const parsed = parseContextFieldSpec(input);
    if (!parsed.success || !parsed.data.data) {
      return fail(parsed.data.message);
    }
    fields.push(parsed.data.data);
  }

  return ok('Fields parsed.', fields);
}
