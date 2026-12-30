import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createDefaultConfig } from '../src/config/defaults';
import { generateNewProject } from '../src/generators/generate-new-project';
import { executeGeneratePlan } from '../src/generators/run-generate';
import {
  collectGeneratePlan,
  generateMenuChoices,
  GENERATE_MENU_MESSAGE,
} from '../src/prompts/generate';
import { type PromptAsk } from '../src/prompts/resolve';

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-generate-'));
}

async function createProject(
  slice: 'api-only' | 'full' | 'web-only' = 'api-only',
): Promise<string> {
  const cwd = tempDir();
  const created = await generateNewProject(
    {
      ...createDefaultConfig('ledger', slice),
      database: slice === 'web-only' ? undefined : 'sqlite',
    },
    cwd,
  );
  expect(created.success).toBe(true);
  return path.join(cwd, 'ledger');
}

function scriptedAsk(answers: Record<string, string | string[]>): PromptAsk {
  const queues = new Map<string, string[]>();
  for (const [name, value] of Object.entries(answers)) {
    queues.set(name, Array.isArray(value) ? [...value] : [value]);
  }

  return async (question) => {
    const queue = queues.get(question.name);
    if (queue && queue.length > 0) {
      return queue.shift() as string;
    }
    return question.defaultValue;
  };
}

describe('interactive generate prompts', () => {
  it('lists api recipes and make targets for an api project', () => {
    const choices = generateMenuChoices(createDefaultConfig('ledger', 'api-only'));
    expect(choices).toEqual(
      expect.arrayContaining([
        'CRUD module',
        'JWT authentication',
        'File upload',
        'Model',
        'Controller',
        'Adapter',
      ]),
    );
    expect(choices).not.toContain('Page');
  });

  it('lists frontend targets when web or mobile exists', () => {
    const choices = generateMenuChoices(createDefaultConfig('ledger', 'full'));
    expect(choices).toEqual(expect.arrayContaining(['Page', 'Component', 'Context']));
  });

  it('omits api recipes from a web-only menu', () => {
    const choices = generateMenuChoices(createDefaultConfig('ledger', 'web-only'));
    expect(choices).toEqual(['HTTP client', 'Page', 'Component', 'Context']);
  });

  it('asks what to create and collects a crud plan', async () => {
    const root = await createProject();
    const asked: string[] = [];
    const ask: PromptAsk = async (question) => {
      asked.push(question.message);
      const answers: Record<string, string> = {
        generateTarget: 'CRUD module',
        context: 'new context',
        newContext: 'billing',
        artifactName: 'invoice',
        fieldName1: 'amount',
        fieldType1: 'number',
        moreFields1: 'no',
      };
      return answers[question.name] ?? question.defaultValue;
    };

    const plan = await collectGeneratePlan({
      config: createDefaultConfig('ledger', 'api-only'),
      projectRoot: root,
      ask,
    });

    expect(asked[0]).toBe(GENERATE_MENU_MESSAGE);
    expect(plan.success).toBe(true);
    expect(plan.data.data).toEqual({
      kind: 'crud',
      context: 'billing',
      name: 'invoice',
      fields: [{ name: 'amount', type: 'number' }],
    });
  });

  it('collects jwt and upload plans without extra fields', async () => {
    const root = await createProject();
    const auth = await collectGeneratePlan({
      config: createDefaultConfig('ledger', 'api-only'),
      projectRoot: root,
      ask: scriptedAsk({ generateTarget: 'JWT authentication' }),
    });
    const upload = await collectGeneratePlan({
      config: createDefaultConfig('ledger', 'api-only'),
      projectRoot: root,
      ask: scriptedAsk({ generateTarget: 'File upload' }),
    });

    expect(auth.data.data).toEqual({ kind: 'auth' });
    expect(upload.data.data).toEqual({ kind: 'upload' });
  });

  it('runs collected crud, auth, and upload plans', async () => {
    const root = await createProject();

    const crud = await executeGeneratePlan(
      {
        kind: 'crud',
        context: 'billing',
        name: 'invoice',
        fields: [{ name: 'amount', type: 'number' }],
      },
      root,
    );
    const auth = await executeGeneratePlan({ kind: 'auth' }, root);
    const upload = await executeGeneratePlan({ kind: 'upload' }, root);

    expect(crud.success).toBe(true);
    expect(auth.success).toBe(true);
    expect(upload.success).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/billing/infra/presentation/invoice.controller.ts',
        ),
      ),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(root, 'apps/api/src/shared/auth/jwt.adapter.ts')),
    ).toBe(true);
    expect(fs.existsSync(path.join(root, 'apps/api/src/shared/http/upload.ts'))).toBe(
      true,
    );
  });

  it('collects model, controller, validator, adapter, and http plans', async () => {
    const root = await createProject();
    const config = createDefaultConfig('ledger', 'api-only');

    const model = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'Model',
        context: 'sample',
        artifactName: 'invoice',
        fieldName1: 'owner',
        fieldType1: 'relation',
        relation1: 'user',
        moreFields1: 'yes',
        fieldName2: 'amount',
        fieldType2: 'number',
        moreFields2: 'no',
        aggregate: 'yes',
      }),
    });
    expect(model.data.data).toEqual({
      kind: 'model',
      context: 'sample',
      name: 'invoice',
      fields: [
        { name: 'owner', type: 'relation', relation: 'user' },
        { name: 'amount', type: 'number' },
      ],
      isAggregate: true,
    });

    const controller = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'Controller',
        context: 'sample',
        controllerName: 'invoice',
        controllerVisibility: 'public',
      }),
    });
    expect(controller.data.data).toEqual({
      kind: 'controller',
      context: 'sample',
      name: 'invoice',
      isPublic: true,
    });

    const validator = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'Validator',
        validatorName: 'invoice',
        fieldName1: 'amount',
        fieldType1: 'number',
        moreFields1: 'no',
      }),
    });
    expect(validator.data.data).toMatchObject({
      kind: 'validator',
      name: 'invoice',
    });

    const adapter = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'Adapter',
        adapterName: 'mail',
        adapterTarget: 'shared',
      }),
    });
    expect(adapter.data.data).toEqual({
      kind: 'adapter',
      name: 'mail',
      target: 'shared',
    });

    const http = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'HTTP client',
        httpClient: 'axios',
      }),
    });
    expect(http.data.data).toEqual({ kind: 'http', client: 'axios' });
  });

  it('collects frontend plans and optional context fields', async () => {
    const root = await createProject('full');
    const config = createDefaultConfig('ledger', 'full');

    const page = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'Page',
        frontendTarget: 'web',
        artifactName: 'dashboard',
      }),
    });
    expect(page.data.data).toEqual({
      kind: 'page',
      name: 'dashboard',
      target: 'web',
    });

    const component = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'Component',
        frontendTarget: 'mobile',
        artifactName: 'badge',
      }),
    });
    expect(component.data.data).toEqual({
      kind: 'component',
      name: 'badge',
      target: 'mobile',
    });

    const context = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'Context',
        frontendTarget: 'web',
        artifactName: 'session',
        wantsFields: 'yes',
        fieldName1: 'token',
        fieldType1: 'string',
        moreFields1: 'no',
      }),
    });
    expect(context.data.data).toEqual({
      kind: 'context',
      name: 'session',
      target: 'web',
      fields: [{ name: 'token', type: 'string' }],
    });

    const webRoot = await createProject('web-only');
    const webPage = await collectGeneratePlan({
      config: createDefaultConfig('ledger', 'web-only'),
      projectRoot: webRoot,
      ask: scriptedAsk({
        generateTarget: 'Page',
        artifactName: 'home',
      }),
    });
    expect(webPage.data.data).toEqual({
      kind: 'page',
      name: 'home',
      target: 'web',
    });

    const emptyContext = await collectGeneratePlan({
      config,
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'Context',
        frontendTarget: 'mobile',
        artifactName: 'theme',
        wantsFields: 'no',
      }),
    });
    expect(emptyContext.data.data).toEqual({
      kind: 'context',
      name: 'theme',
      target: 'mobile',
      fields: [],
    });
  });

  it('rejects an unknown menu choice and invalid names', async () => {
    const root = await createProject();
    const unknown = await collectGeneratePlan({
      config: createDefaultConfig('ledger', 'api-only'),
      projectRoot: root,
      ask: scriptedAsk({ generateTarget: 'Nope' }),
    });
    expect(unknown.success).toBe(false);

    const invalid = await collectGeneratePlan({
      config: createDefaultConfig('ledger', 'api-only'),
      projectRoot: root,
      ask: scriptedAsk({
        generateTarget: 'CRUD module',
        context: 'sample',
        artifactName: '1bad',
      }),
    });
    expect(invalid.success).toBe(false);
  });

  it('runs remaining api and frontend generate plans', async () => {
    const apiRoot = await createProject();
    expect(
      (
        await executeGeneratePlan(
          {
            kind: 'model',
            context: 'billing',
            name: 'invoice',
            fields: [{ name: 'amount', type: 'number' }],
            isAggregate: false,
          },
          apiRoot,
        )
      ).success,
    ).toBe(true);
    expect(
      (
        await executeGeneratePlan(
          {
            kind: 'controller',
            context: 'billing',
            name: 'invoice',
            isPublic: true,
          },
          apiRoot,
        )
      ).success,
    ).toBe(true);
    expect(
      (
        await executeGeneratePlan(
          {
            kind: 'validator',
            name: 'invoice',
            fields: [{ name: 'amount', type: 'number' }],
          },
          apiRoot,
        )
      ).success,
    ).toBe(true);
    expect(
      (
        await executeGeneratePlan(
          { kind: 'adapter', name: 'mail', target: 'shared' },
          apiRoot,
        )
      ).success,
    ).toBe(true);
    expect(
      (await executeGeneratePlan({ kind: 'http', client: 'axios' }, apiRoot)).success,
    ).toBe(true);

    const fullRoot = await createProject('full');
    expect(
      (
        await executeGeneratePlan(
          { kind: 'page', name: 'dashboard', target: 'web' },
          fullRoot,
        )
      ).success,
    ).toBe(true);
    expect(
      (
        await executeGeneratePlan(
          { kind: 'component', name: 'badge', target: 'mobile' },
          fullRoot,
        )
      ).success,
    ).toBe(true);
    expect(
      (
        await executeGeneratePlan(
          {
            kind: 'context',
            name: 'session',
            target: 'web',
            fields: [{ name: 'token', type: 'string' }],
          },
          fullRoot,
        )
      ).success,
    ).toBe(true);
  });
});
