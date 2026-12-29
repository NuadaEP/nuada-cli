import {
  contextSourceDir,
  contextTestDir,
  isValidName,
  requireName,
  siblingTestPath,
  toCamelCase,
  toKebabCase,
  toPascalCase,
} from '../src/naming';

describe('naming', () => {
  it('accepts valid names', () => {
    expect(isValidName('billing')).toBe(true);
    expect(requireName('UserProfile', 'context').success).toBe(true);
  });

  it('rejects missing or invalid names', () => {
    expect(requireName(undefined).success).toBe(false);
    expect(requireName('1bad').success).toBe(false);
  });

  it('converts casing', () => {
    expect(toKebabCase('UserProfile')).toBe('user-profile');
    expect(toPascalCase('user-profile')).toBe('UserProfile');
    expect(toCamelCase('user-profile')).toBe('userProfile');
  });

  it('builds canonical context and sibling test paths', () => {
    expect(contextSourceDir('Billing')).toBe('apps/api/src/context/billing');
    expect(contextTestDir('Billing')).toBe('apps/api/test/context/billing');
    expect(
      siblingTestPath(
        'apps/api/src/context/billing/infra/presentation/invoice.controller.ts',
      ),
    ).toBe(
      'apps/api/test/context/billing/infra/presentation/invoice.controller.test.ts',
    );
  });
});
