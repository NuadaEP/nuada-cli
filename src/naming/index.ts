import { fail, ok, type Processor } from '../shared/domain';
import { teach } from '../runtime/teach';

const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9-_]*$/;

function nameHint(label: string): { next: string; example: string } {
  if (label.includes('context')) {
    return {
      next: 'pass the bounded context as the first argument',
      example: 'nuada make:model billing invoice amount:number',
    };
  }
  if (label.includes('adapter')) {
    return {
      next: 'pass the adapter name',
      example: 'nuada make:adapter mail --yes --context billing',
    };
  }
  return {
    next: `pass a valid ${label}`,
    example: 'nuada make:scaffold billing invoice amount:number',
  };
}

export function isValidName(name: string): boolean {
  return NAME_PATTERN.test(name);
}

export function requireName(
  name: string | undefined,
  label = 'name',
): Processor<string> {
  const hint = nameHint(label);

  if (!name || name.trim() === '') {
    return fail(teach(`Missing ${label}.`, hint.next, hint.example));
  }

  if (!isValidName(name)) {
    return fail(
      teach(
        `Invalid ${label} "${name}". Use letters, numbers, hyphens, or underscores.`,
        hint.next,
        hint.example,
      ),
    );
  }

  return ok(`${label} accepted.`, name);
}

export function toKebabCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase();
}

export function toPascalCase(value: string): string {
  return toKebabCase(value)
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function toCamelCase(value: string): string {
  const pascal = toPascalCase(value);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export function contextSourceDir(context: string): string {
  return `apps/api/src/context/${toKebabCase(context)}`;
}

export function contextTestDir(context: string): string {
  return `apps/api/test/context/${toKebabCase(context)}`;
}

export function siblingTestPath(sourcePath: string): string {
  const normalized = sourcePath.replace(/\\/g, '/');

  if (normalized.includes('/src/')) {
    return normalized.replace('/src/', '/test/').replace(/\.ts$/, '.test.ts');
  }

  return normalized.replace(/\.ts$/, '.test.ts');
}
