import { resolveAnswer } from '../src/prompts/resolve';

describe('prompt resolver', () => {
  const question = {
    name: 'database',
    message: 'Database?',
    choices: ['postgresql', 'sqlite'] as const,
    defaultValue: 'postgresql' as const,
  };

  it('uses flags before defaults', async () => {
    const result = await resolveAnswer(question, {
      yes: true,
      flagValue: 'sqlite',
    });
    expect(result.data.data).toBe('sqlite');
  });

  it('uses defaults when --yes is set', async () => {
    const result = await resolveAnswer(question, { yes: true });
    expect(result.data.data).toBe('postgresql');
  });

  it('asks when interactive', async () => {
    const result = await resolveAnswer(question, {
      yes: false,
      ask: async () => 'sqlite',
    });
    expect(result.data.data).toBe('sqlite');
  });

  it('rejects invalid values', async () => {
    const result = await resolveAnswer(question, {
      yes: true,
      flagValue: 'oracle',
    });
    expect(result.success).toBe(false);
  });
});
