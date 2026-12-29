import { teach } from '../runtime/teach';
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
    return fail(
      teach(
        `Invalid field "${input}". Use field:type.`,
        'pass fields as name:type',
        'nuada make:model billing invoice amount:number paid:boolean',
      ),
    );
  }

  const name = rawName.trim();
  const typeToken = rawType.trim().toLowerCase();

  if (typeToken.startsWith('relation=')) {
    const relation = typeToken.slice('relation='.length);
    if (!relation) {
      return fail(
        teach(
          `Relation field "${name}" is missing a target.`,
          'use relation=<model>',
          'nuada make:model billing invoice owner:relation=user',
        ),
      );
    }

    return ok('Field parsed.', { name, type: 'relation', relation });
  }

  if (typeToken === 'relation') {
    return fail(
      teach(
        `Relation field "${name}" must be relation=<target>.`,
        'use relation=<model>',
        'nuada make:model billing invoice owner:relation=user',
      ),
    );
  }

  if (!isFieldType(typeToken)) {
    return fail(
      teach(
        `Unknown type "${rawType}" for field "${name}". Valid types: ${FIELD_TYPES.join(', ')}.`,
        'use a supported field type',
        'nuada make:model billing invoice amount:number',
      ),
    );
  }

  return ok('Field parsed.', { name, type: typeToken });
}

export function parseFieldSpecs(inputs: string[]): Processor<FieldSpec[]> {
  if (inputs.length === 0) {
    return fail(
      teach(
        'At least one field:type pair is required.',
        'append one or more field:type arguments',
        'nuada make:model billing invoice amount:number',
      ),
    );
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
