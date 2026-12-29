import { skillsForConfig } from '../src/skills/catalog';
import { type NuadaConfig } from '../src/config';

function config(
  partial: Partial<NuadaConfig> & Pick<NuadaConfig, 'apps' | 'slice'>,
): NuadaConfig {
  return {
    name: 'demo',
    version: 2,
    contexts: [],
    protocol: 'rest',
    httpClient: 'fetch',
    ...partial,
  };
}

describe('skills catalog', () => {
  it('always includes command and global skills', () => {
    const names = skillsForConfig(
      config({
        slice: 'web-only',
        apps: { api: false, web: true, mobile: false },
        webFramework: 'next',
      }),
    ).map((skill) => skill.name);

    expect(names).toEqual(
      expect.arrayContaining(['nuada-cli', 'nuada-new', 'grill-me', 'user-qa']),
    );
    expect(names).toContain('nuada-web');
    expect(names).toContain('nextjs');
    expect(names).not.toContain('nuada-api');
    expect(names).not.toContain('nuada-mobile');
  });

  it('adds prisma postgres skills for a postgres api', () => {
    const names = skillsForConfig(
      config({
        slice: 'api-only',
        apps: { api: true, web: false, mobile: false },
        database: 'postgresql',
      }),
    ).map((skill) => skill.name);

    expect(names).toEqual(
      expect.arrayContaining([
        'nuada-api',
        'nuada-add-field',
        'nuada-create-adapter',
        'nuada-public-endpoint',
        'express-api',
        'prisma-cli',
        'prisma-postgres',
        'postgresql',
      ]),
    );
    expect(names).not.toContain('shadcn');
  });

  it('skips next and shadcn on mobile-only, keeps nativewind', () => {
    const names = skillsForConfig(
      config({ slice: 'mobile-only', apps: { api: false, web: false, mobile: true } }),
    ).map((skill) => skill.name);

    expect(names).toEqual(
      expect.arrayContaining([
        'nuada-mobile',
        'react-native-skills',
        'expo-dev-client',
        'expo-tailwind-setup',
        'frontend-design',
      ]),
    );
    expect(names).not.toContain('nextjs');
    expect(names).not.toContain('shadcn');
  });

  it('adds shadcn once when web and mobile exist', () => {
    const names = skillsForConfig(
      config({
        slice: 'full',
        apps: { api: true, web: true, mobile: true },
        database: 'sqlite',
        webFramework: 'react',
      }),
    ).map((skill) => skill.name);

    expect(names.filter((name) => name === 'shadcn')).toHaveLength(1);
    expect(names.filter((name) => name === 'frontend-design')).toHaveLength(1);
    expect(names).not.toContain('nextjs');
    expect(names).not.toContain('prisma-postgres');
  });
});
