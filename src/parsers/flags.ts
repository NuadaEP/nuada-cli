import {
  AUTH_MODES,
  DATABASES,
  DEFAULT_AUTH_TTL_MINUTES,
  DEFAULT_DATABASE,
  DEFAULT_HTTP_CLIENT,
  DEFAULT_PROTOCOL,
  DEFAULT_RSA,
  DEFAULT_WEB_FRAMEWORK,
  HTTP_CLIENTS,
  type NuadaConfig,
  PROTOCOLS,
  WEB_FRAMEWORKS,
} from '../config';
import { createDefaultConfig } from '../config/defaults';
import { parseSliceFlags } from '../config/slices';
import { fail, ok, type Processor } from '../shared/domain';
import { requireName } from '../naming';

export interface NewCommandFlags {
  yes: boolean;
  sliceFlags: Record<string, unknown>;
  next: boolean;
  react: boolean;
  database?: string;
  protocol?: string;
  auth?: string;
  oauth: string[];
  ttl?: number;
  http?: string;
  rsa?: boolean;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

function asOptionalBoolean(value: unknown, negated: unknown): boolean | undefined {
  if (negated === true || negated === 'true') {
    return false;
  }

  if (value === true || value === 'true' || value === 'yes') {
    return true;
  }

  if (value === false || value === 'false' || value === 'no') {
    return false;
  }

  return undefined;
}

function collectOauth(options: Record<string, unknown>): string[] {
  const values: string[] = [];
  const raw = options.oauth;

  if (typeof raw === 'string') {
    values.push(raw);
  } else if (Array.isArray(raw)) {
    values.push(...raw.filter((item): item is string => typeof item === 'string'));
  }

  for (const [key, value] of Object.entries(options)) {
    if (key.startsWith('oauth:') && value) {
      values.push(key.slice('oauth:'.length));
    }
  }

  return [...new Set(values.filter(Boolean))];
}

export function readNewCommandFlags(options: Record<string, unknown>): NewCommandFlags {
  return {
    yes: Boolean(options.yes ?? options.y),
    sliceFlags: options,
    next: Boolean(options.next),
    react: Boolean(options.react),
    database: asString(options.database ?? options.db),
    protocol: asString(options.protocol),
    auth: asString(options.auth),
    oauth: collectOauth(options),
    ttl: asNumber(options.ttl),
    http: asString(options.http),
    rsa: asOptionalBoolean(options.rsa, options['no-rsa'] ?? options.noRsa),
  };
}

function includes<T extends string>(list: readonly T[], value: string): value is T {
  return (list as readonly string[]).includes(value);
}

export function resolveNewConfig(
  projectName: string | undefined,
  flags: NewCommandFlags,
): Processor<NuadaConfig> {
  const name = requireName(projectName, 'project name');
  if (!name.success || !name.data.data) {
    return fail(name.data.message);
  }

  const slice = parseSliceFlags(flags.sliceFlags);
  if (!slice.success || !slice.data.data) {
    return fail(slice.data.message);
  }

  if (flags.next && flags.react) {
    return fail('Choose only one web framework flag: --next or --react.');
  }

  const config = createDefaultConfig(name.data.data, slice.data.data);

  if (config.apps.web) {
    config.webFramework = flags.react
      ? 'react'
      : flags.next
        ? 'next'
        : DEFAULT_WEB_FRAMEWORK;
  } else if (flags.next || flags.react) {
    return fail('Web framework flags require a slice that includes web.');
  }

  if (flags.database) {
    if (!config.apps.api) {
      return fail('--database requires a slice that includes api.');
    }
    if (!includes(DATABASES, flags.database)) {
      return fail(`Invalid database: ${flags.database}.`);
    }
    config.database = flags.database;
  } else if (config.apps.api) {
    config.database = DEFAULT_DATABASE;
  }

  if (flags.protocol) {
    if (!includes(PROTOCOLS, flags.protocol)) {
      return fail(`Invalid protocol: ${flags.protocol}.`);
    }
    config.protocol = flags.protocol;
  } else {
    config.protocol = DEFAULT_PROTOCOL;
  }

  if (flags.auth) {
    if (!config.apps.api) {
      return fail('--auth requires a slice that includes api.');
    }
    if (!includes(AUTH_MODES, flags.auth)) {
      return fail(`Invalid auth mode: ${flags.auth}.`);
    }
    config.auth = flags.auth;
  }

  if (flags.oauth.length > 0) {
    if (!config.apps.api) {
      return fail('OAuth strategies require a slice that includes api.');
    }
    config.auth = 'oauth';
    config.oauthStrategies = flags.oauth;
  }

  if (flags.ttl !== undefined) {
    if (!config.apps.api) {
      return fail('--ttl requires a slice that includes api.');
    }
    if (flags.ttl <= 0) {
      return fail('--ttl must be a positive number of minutes.');
    }
    config.authTtlMinutes = flags.ttl;
  } else if (config.apps.api) {
    config.authTtlMinutes = DEFAULT_AUTH_TTL_MINUTES;
  }

  if (flags.rsa !== undefined) {
    if (!config.apps.api) {
      return fail('--rsa requires a slice that includes api.');
    }
    config.rsa = flags.rsa;
  } else if (config.apps.api) {
    config.rsa = DEFAULT_RSA;
  }

  if (flags.http) {
    if (!includes(HTTP_CLIENTS, flags.http)) {
      return fail(`Invalid HTTP client: ${flags.http}.`);
    }
    config.httpClient = flags.http;
  } else {
    config.httpClient = DEFAULT_HTTP_CLIENT;
  }

  if (
    config.apps.web &&
    config.webFramework &&
    !includes(WEB_FRAMEWORKS, config.webFramework)
  ) {
    return fail(`Invalid web framework: ${config.webFramework}.`);
  }

  return ok('New project config resolved.', config);
}
