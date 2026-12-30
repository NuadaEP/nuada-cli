import {
  AUTH_MODES,
  DATABASES,
  DEFAULT_AUTH,
  DEFAULT_AUTH_TTL_MINUTES,
  DEFAULT_DATABASE,
  DEFAULT_PROTOCOL,
  DEFAULT_RSA,
  DEFAULT_SLICE,
  DEFAULT_WEB_FRAMEWORK,
  PROTOCOLS,
  SLICES,
  WEB_FRAMEWORKS,
  appsFromSlice,
  hasSliceFlag,
  isSlice,
  parseSliceFlags,
  type AuthMode,
  type Database,
  type NuadaConfig,
  type Protocol,
  type Slice,
  type WebFramework,
} from '../config';
import { resolveNewConfig, type NewCommandFlags } from '../parsers/flags';
import { fail, type Processor } from '../shared/domain';
import { requireName } from '../naming';
import { resolveAnswer, type PromptAsk } from './resolve';

export interface NewProjectPromptInput {
  projectName?: string;
  flags: NewCommandFlags;
  ask?: PromptAsk;
  askText?: (question: {
    name: string;
    message: string;
    defaultValue: string;
  }) => Promise<string>;
}

function cloneFlags(flags: NewCommandFlags, slice?: Slice): NewCommandFlags {
  const sliceFlags = { ...flags.sliceFlags };
  if (slice) {
    for (const candidate of SLICES) {
      delete sliceFlags[candidate];
      const camel = candidate.replace(/-([a-z])/g, (_, letter: string) =>
        letter.toUpperCase(),
      );
      delete sliceFlags[camel];
    }
    sliceFlags[slice] = true;
  }

  return {
    ...flags,
    sliceFlags,
  };
}

async function askTextValue(
  input: NewProjectPromptInput,
  question: { name: string; message: string; defaultValue: string },
): Promise<string> {
  if (input.flags.yes || !input.askText) {
    return question.defaultValue;
  }

  const answer = await input.askText(question);
  return answer.trim() === '' ? question.defaultValue : answer.trim();
}

export async function collectNewProjectConfig(
  input: NewProjectPromptInput,
): Promise<Processor<NuadaConfig>> {
  let projectName = input.projectName;

  if (!projectName) {
    projectName = await askTextValue(input, {
      name: 'name',
      message: 'Project name?',
      defaultValue: '',
    });
  }

  const name = requireName(projectName, 'project name');
  if (!name.success || !name.data.data) {
    return fail(name.data.message);
  }

  const flags = cloneFlags(input.flags);
  const interactive = !flags.yes && Boolean(input.ask);

  if (interactive && !hasSliceFlag(flags.sliceFlags)) {
    const sliceAnswer = await resolveAnswer(
      {
        name: 'slice',
        message: 'Which apps should this project include?',
        choices: SLICES,
        defaultValue: DEFAULT_SLICE,
      },
      { yes: false, ask: input.ask },
    );
    if (!sliceAnswer.success || !sliceAnswer.data.data) {
      return fail(sliceAnswer.data.message);
    }
    if (!isSlice(sliceAnswer.data.data)) {
      return fail(`Invalid slice: ${sliceAnswer.data.data}.`);
    }
    Object.assign(flags, cloneFlags(flags, sliceAnswer.data.data));
  }

  const slice = parseSliceFlags(flags.sliceFlags);
  if (!slice.success || !slice.data.data) {
    return fail(slice.data.message);
  }

  const apps = appsFromSlice(slice.data.data);

  if (interactive && apps.web && !flags.next && !flags.react) {
    const framework = await resolveAnswer<WebFramework>(
      {
        name: 'webFramework',
        message: 'Web framework?',
        choices: WEB_FRAMEWORKS,
        defaultValue: DEFAULT_WEB_FRAMEWORK,
      },
      { yes: false, ask: input.ask },
    );
    if (!framework.success || !framework.data.data) {
      return fail(framework.data.message);
    }
    flags.next = framework.data.data === 'next';
    flags.react = framework.data.data === 'react';
  }

  if (apps.api) {
    if (interactive && !flags.database) {
      const database = await resolveAnswer<Database>(
        {
          name: 'database',
          message: 'Database?',
          choices: DATABASES,
          defaultValue: DEFAULT_DATABASE,
        },
        { yes: false, ask: input.ask },
      );
      if (!database.success || !database.data.data) {
        return fail(database.data.message);
      }
      flags.database = database.data.data;
    }

    if (interactive && !flags.protocol) {
      const protocol = await resolveAnswer<Protocol>(
        {
          name: 'protocol',
          message: 'API protocol?',
          choices: PROTOCOLS,
          defaultValue: DEFAULT_PROTOCOL,
        },
        { yes: false, ask: input.ask },
      );
      if (!protocol.success || !protocol.data.data) {
        return fail(protocol.data.message);
      }
      flags.protocol = protocol.data.data;
    }

    if (interactive && !flags.auth && flags.oauth.length === 0) {
      const auth = await resolveAnswer<AuthMode>(
        {
          name: 'auth',
          message: 'Authentication?',
          choices: AUTH_MODES,
          defaultValue: DEFAULT_AUTH,
        },
        { yes: false, ask: input.ask },
      );
      if (!auth.success || !auth.data.data) {
        return fail(auth.data.message);
      }
      flags.auth = auth.data.data;
    }

    if (
      (flags.auth === 'oauth' || flags.oauth.length > 0) &&
      flags.oauth.length === 0
    ) {
      const strategies = await askTextValue(input, {
        name: 'oauth',
        message: 'OAuth strategies (comma-separated)?',
        defaultValue: 'google',
      });
      flags.oauth = strategies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      flags.auth = 'oauth';
    }

    if (interactive && flags.ttl === undefined && flags.auth !== 'none') {
      const ttlAnswer = await askTextValue(input, {
        name: 'ttl',
        message: 'Auth token TTL in minutes?',
        defaultValue: String(DEFAULT_AUTH_TTL_MINUTES),
      });
      const ttl = Number(ttlAnswer);
      if (!Number.isFinite(ttl) || ttl <= 0) {
        return fail('Auth token TTL must be a positive number of minutes.');
      }
      flags.ttl = ttl;
    }

    if (interactive && flags.rsa === undefined) {
      const rsa = await resolveAnswer(
        {
          name: 'rsa',
          message: 'Configure RSA for JWT?',
          choices: ['yes', 'no'],
          defaultValue: DEFAULT_RSA ? 'yes' : 'no',
        },
        { yes: false, ask: input.ask },
      );
      if (!rsa.success || !rsa.data.data) {
        return fail(rsa.data.message);
      }
      flags.rsa = rsa.data.data === 'yes';
    }
  } else if (interactive && (apps.web || apps.mobile) && !flags.protocol) {
    const protocol = await resolveAnswer<Protocol>(
      {
        name: 'protocol',
        message: 'Client protocol?',
        choices: PROTOCOLS,
        defaultValue: DEFAULT_PROTOCOL,
      },
      { yes: false, ask: input.ask },
    );
    if (!protocol.success || !protocol.data.data) {
      return fail(protocol.data.message);
    }
    flags.protocol = protocol.data.data;
  }

  return resolveNewConfig(name.data.data, flags);
}
