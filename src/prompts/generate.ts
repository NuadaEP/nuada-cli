import { type NuadaConfig } from '../config';
import { HTTP_CLIENTS, type HttpClient } from '../config/types';
import { listAdapterTargets } from '../generators/api/adapter';
import { listDirectories } from '../generators/api/patch';
import { requireName } from '../naming';
import { FIELD_TYPES, parseFieldSpec, type FieldSpec } from '../parsers/fields';
import {
  parseContextFieldSpec,
  type ContextFieldSpec,
} from '../parsers/context-fields';
import { teach } from '../runtime/teach';
import { fail, ok, type Processor } from '../shared/domain';
import { type PromptAsk } from './resolve';

export const GENERATE_MENU_MESSAGE = 'What do you want to create?';
export const NEW_CONTEXT_CHOICE = 'new context';

const API_GENERATE_CHOICES = [
  'CRUD module',
  'JWT authentication',
  'File upload',
  'Model',
  'Controller',
  'Validator',
  'Adapter',
] as const;

const FRONTEND_GENERATE_CHOICES = ['Page', 'Component', 'Context'] as const;

export const GENERATE_CHOICES = [
  ...API_GENERATE_CHOICES,
  'HTTP client',
  ...FRONTEND_GENERATE_CHOICES,
] as const;

export type GenerateChoice = (typeof GENERATE_CHOICES)[number];

export type GeneratePlan =
  | {
      kind: 'crud';
      context: string;
      name: string;
      fields: FieldSpec[];
    }
  | { kind: 'auth' }
  | { kind: 'upload' }
  | {
      kind: 'model';
      context: string;
      name: string;
      fields: FieldSpec[];
      isAggregate: boolean;
    }
  | {
      kind: 'controller';
      context: string;
      name: string;
      isPublic: boolean;
    }
  | { kind: 'validator'; name: string; fields: FieldSpec[] }
  | { kind: 'adapter'; name: string; target: string }
  | { kind: 'http'; client: HttpClient }
  | {
      kind: 'page' | 'component';
      name: string;
      target: 'web' | 'mobile';
    }
  | {
      kind: 'context';
      name: string;
      target: 'web' | 'mobile';
      fields: ContextFieldSpec[];
    };

export function generateMenuChoices(config: NuadaConfig): GenerateChoice[] {
  const choices: GenerateChoice[] = [];
  if (config.apps.api) {
    choices.push(...API_GENERATE_CHOICES);
  }
  if (config.apps.api || config.apps.web || config.apps.mobile) {
    choices.push('HTTP client');
  }
  if (config.apps.web || config.apps.mobile) {
    choices.push(...FRONTEND_GENERATE_CHOICES);
  }
  return choices;
}

async function askRequiredName(
  ask: PromptAsk,
  question: { name: string; message: string; label: string },
): Promise<Processor<string>> {
  const answer = (
    await ask({
      name: question.name,
      message: question.message,
      defaultValue: '',
    })
  ).trim();
  return requireName(answer, question.label);
}

async function askYesNo(
  ask: PromptAsk,
  question: { name: string; message: string; defaultValue: 'yes' | 'no' },
): Promise<boolean> {
  const answer = await ask({
    name: question.name,
    message: question.message,
    choices: ['yes', 'no'],
    defaultValue: question.defaultValue,
  });
  return answer === 'yes';
}

async function askContextName(
  ask: PromptAsk,
  projectRoot: string,
): Promise<Processor<string>> {
  const contexts = listDirectories(projectRoot, 'apps/api/src/context');
  if (contexts.length === 0) {
    return askRequiredName(ask, {
      name: 'context',
      message: 'Bounded context name?',
      label: 'context',
    });
  }

  const selected = await ask({
    name: 'context',
    message: 'Bounded context?',
    choices: [...contexts, NEW_CONTEXT_CHOICE],
    defaultValue: contexts.includes('sample') ? 'sample' : (contexts[0] ?? ''),
  });

  if (selected !== NEW_CONTEXT_CHOICE) {
    return requireName(selected, 'context');
  }

  return askRequiredName(ask, {
    name: 'newContext',
    message: 'New bounded context name?',
    label: 'context',
  });
}

async function askApiFields(
  ask: PromptAsk,
  required: boolean,
): Promise<Processor<FieldSpec[]>> {
  const fields: FieldSpec[] = [];

  if (!required) {
    const wantsFields = await askYesNo(ask, {
      name: 'wantsFields',
      message: 'Add fields?',
      defaultValue: 'no',
    });
    if (!wantsFields) {
      return ok('No fields.', fields);
    }
  }

  while (true) {
    const fieldName = await askRequiredName(ask, {
      name: `fieldName${fields.length + 1}`,
      message: 'Field name?',
      label: 'field name',
    });
    if (!fieldName.success || !fieldName.data.data) {
      return fail(fieldName.data.message);
    }

    const type = await ask({
      name: `fieldType${fields.length + 1}`,
      message: `Type for ${fieldName.data.data}?`,
      choices: [...FIELD_TYPES],
      defaultValue: 'string',
    });

    let spec = `${fieldName.data.data}:${type}`;
    if (type === 'relation') {
      const target = await askRequiredName(ask, {
        name: `relation${fields.length + 1}`,
        message: 'Related model name?',
        label: 'relation target',
      });
      if (!target.success || !target.data.data) {
        return fail(target.data.message);
      }
      spec = `${fieldName.data.data}:relation=${target.data.data}`;
    }

    const parsed = parseFieldSpec(spec);
    if (!parsed.success || !parsed.data.data) {
      return fail(parsed.data.message);
    }
    fields.push(parsed.data.data);

    const more = await askYesNo(ask, {
      name: `moreFields${fields.length}`,
      message: 'Add another field?',
      defaultValue: required && fields.length === 0 ? 'yes' : 'no',
    });
    if (!more) {
      break;
    }
  }

  if (required && fields.length === 0) {
    return fail(
      teach(
        'At least one field:type pair is required.',
        'add a field when prompted',
        'nuada recipe:crud billing invoice amount:number',
      ),
    );
  }

  return ok('Fields collected.', fields);
}

async function askNamedRequiredFields(
  ask: PromptAsk,
  question: { name: string; message: string; label: string },
): Promise<Processor<{ name: string; fields: FieldSpec[] }>> {
  const name = await askRequiredName(ask, question);
  if (!name.success || !name.data.data) {
    return fail(name.data.message);
  }

  const fields = await askApiFields(ask, true);
  if (!fields.success || !fields.data.data) {
    return fail(fields.data.message);
  }

  return ok('Named fields collected.', {
    name: name.data.data,
    fields: fields.data.data,
  });
}

async function askFrontendTarget(
  ask: PromptAsk,
  config: NuadaConfig,
): Promise<Processor<'web' | 'mobile'>> {
  if (config.apps.web && config.apps.mobile) {
    const target = await ask({
      name: 'frontendTarget',
      message: 'Web or mobile?',
      choices: ['web', 'mobile'],
      defaultValue: 'web',
    });
    if (target !== 'web' && target !== 'mobile') {
      return fail(`Invalid frontend target "${target}".`);
    }
    return ok('Frontend target selected.', target);
  }

  if (config.apps.web) {
    return ok('Frontend target selected.', 'web');
  }
  if (config.apps.mobile) {
    return ok('Frontend target selected.', 'mobile');
  }

  return fail(
    teach(
      'This project has no web or mobile app.',
      'create a project that includes web or mobile',
      'nuada new my-app --yes --full',
    ),
  );
}

export async function collectGeneratePlan(input: {
  config: NuadaConfig;
  projectRoot: string;
  ask: PromptAsk;
}): Promise<Processor<GeneratePlan>> {
  const choices = generateMenuChoices(input.config);
  if (choices.length === 0) {
    return fail(
      teach(
        'This project has no apps that generate can extend.',
        'create a Nuada project first',
        'nuada new my-app --yes --full',
      ),
    );
  }

  const selected = (await input.ask({
    name: 'generateTarget',
    message: GENERATE_MENU_MESSAGE,
    choices,
    defaultValue: choices[0] ?? 'CRUD module',
  })) as GenerateChoice;

  if (!choices.includes(selected)) {
    return fail(
      teach(
        `Unknown choice "${selected}".`,
        'pick one of the listed options',
        'nuada generate',
      ),
    );
  }

  if (selected === 'JWT authentication') {
    return ok('Plan collected.', { kind: 'auth' });
  }

  if (selected === 'File upload') {
    return ok('Plan collected.', { kind: 'upload' });
  }

  if (selected === 'HTTP client') {
    const client = (await input.ask({
      name: 'httpClient',
      message: 'HTTP client?',
      choices: [...HTTP_CLIENTS],
      defaultValue: input.config.httpClient ?? 'fetch',
    })) as HttpClient;
    if (!(HTTP_CLIENTS as readonly string[]).includes(client)) {
      return fail(`Invalid HTTP client "${client}".`);
    }
    return ok('Plan collected.', { kind: 'http', client });
  }

  if (selected === 'Adapter') {
    const name = await askRequiredName(input.ask, {
      name: 'adapterName',
      message: 'Adapter name?',
      label: 'adapter name',
    });
    if (!name.success || !name.data.data) {
      return fail(name.data.message);
    }
    const targets = listAdapterTargets(input.projectRoot);
    const target = await input.ask({
      name: 'adapterTarget',
      message: 'Where should the adapter live?',
      choices: targets,
      defaultValue: targets.includes('sample') ? 'sample' : (targets[0] ?? 'shared'),
    });
    return ok('Plan collected.', {
      kind: 'adapter',
      name: name.data.data,
      target,
    });
  }

  if (selected === 'Validator') {
    const named = await askNamedRequiredFields(input.ask, {
      name: 'validatorName',
      message: 'Validator name?',
      label: 'validator name',
    });
    if (!named.success || !named.data.data) {
      return fail(named.data.message);
    }
    return ok('Plan collected.', {
      kind: 'validator',
      name: named.data.data.name,
      fields: named.data.data.fields,
    });
  }

  if (selected === 'Page' || selected === 'Component' || selected === 'Context') {
    const target = await askFrontendTarget(input.ask, input.config);
    if (!target.success || !target.data.data) {
      return fail(target.data.message);
    }
    const name = await askRequiredName(input.ask, {
      name: 'artifactName',
      message: `${selected} name?`,
      label: `${selected.toLowerCase()} name`,
    });
    if (!name.success || !name.data.data) {
      return fail(name.data.message);
    }

    if (selected === 'Context') {
      const rawFields = await askApiFields(input.ask, false);
      if (!rawFields.success || !rawFields.data.data) {
        return fail(rawFields.data.message);
      }
      const fields: ContextFieldSpec[] = [];
      for (const field of rawFields.data.data) {
        const spec =
          field.type === 'relation'
            ? `${field.name}:relation=${field.relation}`
            : `${field.name}:${field.type}`;
        const parsed = parseContextFieldSpec(spec);
        if (!parsed.success || !parsed.data.data) {
          return fail(parsed.data.message);
        }
        fields.push(parsed.data.data);
      }
      return ok('Plan collected.', {
        kind: 'context',
        name: name.data.data,
        target: target.data.data,
        fields,
      });
    }

    return ok('Plan collected.', {
      kind: selected === 'Page' ? 'page' : 'component',
      name: name.data.data,
      target: target.data.data,
    });
  }

  const context = await askContextName(input.ask, input.projectRoot);
  if (!context.success || !context.data.data) {
    return fail(context.data.message);
  }

  if (selected === 'Controller') {
    const name = await askRequiredName(input.ask, {
      name: 'controllerName',
      message: 'Controller name?',
      label: 'controller name',
    });
    if (!name.success || !name.data.data) {
      return fail(name.data.message);
    }
    const visibility = await input.ask({
      name: 'controllerVisibility',
      message: 'Should this endpoint be public?',
      choices: ['private', 'public'],
      defaultValue: 'private',
    });
    return ok('Plan collected.', {
      kind: 'controller',
      context: context.data.data,
      name: name.data.data,
      isPublic: visibility === 'public',
    });
  }

  const artifactLabel = selected === 'CRUD module' ? 'module' : 'model';
  const named = await askNamedRequiredFields(input.ask, {
    name: 'artifactName',
    message: `${selected === 'CRUD module' ? 'CRUD module' : 'Model'} name?`,
    label: `${artifactLabel} name`,
  });
  if (!named.success || !named.data.data) {
    return fail(named.data.message);
  }

  if (selected === 'CRUD module') {
    return ok('Plan collected.', {
      kind: 'crud',
      context: context.data.data,
      name: named.data.data.name,
      fields: named.data.data.fields,
    });
  }

  const isAggregate = await askYesNo(input.ask, {
    name: 'aggregate',
    message: 'Generate as an aggregate?',
    defaultValue: 'no',
  });

  return ok('Plan collected.', {
    kind: 'model',
    context: context.data.data,
    name: named.data.data.name,
    fields: named.data.data.fields,
    isAggregate,
  });
}
