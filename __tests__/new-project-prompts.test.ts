import { readNewCommandFlags } from '../src/parsers/flags';
import { collectNewProjectConfig } from '../src/prompts/new-project';

describe('nuada new prompts', () => {
  it('uses defaults when --yes is set', async () => {
    const result = await collectNewProjectConfig({
      projectName: 'acme',
      flags: readNewCommandFlags({ yes: true }),
    });

    expect(result.success).toBe(true);
    expect(result.data.data).toMatchObject({
      name: 'acme',
      slice: 'full',
      database: 'postgresql',
      protocol: 'rest',
      auth: 'jwt',
      webFramework: 'next',
    });
  });

  it('asks deterministic questions when flags are missing', async () => {
    const answers: Record<string, string> = {
      slice: 'api-only',
      database: 'sqlite',
      protocol: 'graphql',
      auth: 'none',
    };

    const result = await collectNewProjectConfig({
      projectName: 'api',
      flags: readNewCommandFlags({}),
      ask: async (question) => answers[question.name] ?? question.defaultValue,
      askText: async (question) => question.defaultValue,
    });

    expect(result.success).toBe(true);
    expect(result.data.data).toMatchObject({
      slice: 'api-only',
      database: 'sqlite',
      protocol: 'graphql',
      auth: 'none',
    });
    expect(result.data.data?.webFramework).toBeUndefined();
  });

  it('asks web and mobile for protocol only when api is absent', async () => {
    const asked: string[] = [];
    const result = await collectNewProjectConfig({
      projectName: 'site',
      flags: readNewCommandFlags({ 'web-only': true }),
      ask: async (question) => {
        asked.push(question.name);
        return question.name === 'protocol' ? 'graphql' : question.defaultValue;
      },
      askText: async (question) => question.defaultValue,
    });

    expect(result.success).toBe(true);
    expect(asked).toEqual(['webFramework', 'protocol']);
    expect(result.data.data?.protocol).toBe('graphql');
    expect(result.data.data?.webFramework).toBe('next');
  });
});
