import { parseSliceFlags } from '../src/config/slices';
import { readNewCommandFlags, resolveNewConfig } from '../src/parsers/flags';

describe('new command flags', () => {
  it('defaults to the full slice, next, jwt, postgres, rest, and fetch', () => {
    const flags = readNewCommandFlags({ yes: true });
    const resolved = resolveNewConfig('acme', flags);

    expect(resolved.success).toBe(true);
    expect(resolved.data.data).toMatchObject({
      name: 'acme',
      version: 2,
      slice: 'full',
      apps: { api: true, web: true, mobile: true },
      database: 'postgresql',
      protocol: 'rest',
      auth: 'jwt',
      webFramework: 'next',
      httpClient: 'fetch',
      rsa: false,
    });
  });

  it('honors --rsa and rejects rsa flags without api', () => {
    const enabled = resolveNewConfig(
      'acme',
      readNewCommandFlags({ yes: true, rsa: true }),
    );
    expect(enabled.data.data?.rsa).toBe(true);

    const rejected = resolveNewConfig(
      'site',
      readNewCommandFlags({ yes: true, 'web-only': true, rsa: true }),
    );
    expect(rejected.success).toBe(false);

    const disabled = resolveNewConfig(
      'acme',
      readNewCommandFlags({ yes: true, 'no-rsa': true }),
    );
    expect(disabled.data.data?.rsa).toBe(false);
  });

  it('honors slice and framework flags', () => {
    const flags = readNewCommandFlags({
      yes: true,
      'api-only': true,
      database: 'sqlite',
      protocol: 'graphql',
    });
    const resolved = resolveNewConfig('api', flags);

    expect(resolved.success).toBe(true);
    expect(resolved.data.data?.slice).toBe('api-only');
    expect(resolved.data.data?.apps).toEqual({
      api: true,
      web: false,
      mobile: false,
    });
    expect(resolved.data.data?.webFramework).toBeUndefined();
    expect(resolved.data.data?.database).toBe('sqlite');
    expect(resolved.data.data?.protocol).toBe('graphql');
  });

  it('rejects conflicting slice or framework flags', () => {
    expect(parseSliceFlags({ full: true, 'api-only': true }).success).toBe(false);
    expect(
      resolveNewConfig('web', readNewCommandFlags({ next: true, react: true })).success,
    ).toBe(false);
  });
});
