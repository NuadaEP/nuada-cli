import { fail, ok, type Processor } from '../shared/domain';
import {
  AUTH_MODES,
  DATABASES,
  HTTP_CLIENTS,
  type NuadaConfig,
  NUADA_CONFIG_VERSION,
  PROTOCOLS,
  SLICES,
  WEB_FRAMEWORKS,
} from './types';
import { appsFromSlice } from './slices';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

export function validateNuadaConfig(input: unknown): Processor<NuadaConfig> {
  if (!isRecord(input)) {
    return fail('nuada.config.json must be an object.');
  }

  if (typeof input.name !== 'string' || input.name.trim() === '') {
    return fail('nuada.config.json is missing a project name.');
  }

  if (input.version !== NUADA_CONFIG_VERSION) {
    return fail(
      `nuada.config.json version must be ${NUADA_CONFIG_VERSION}. Found: ${String(input.version)}.`,
    );
  }

  if (!includes(SLICES, input.slice)) {
    return fail(`Invalid slice: ${String(input.slice)}.`);
  }

  if (!isRecord(input.apps)) {
    return fail('nuada.config.json is missing apps.');
  }

  const apps = {
    api: Boolean(input.apps.api),
    web: Boolean(input.apps.web),
    mobile: Boolean(input.apps.mobile),
  };
  const expected = appsFromSlice(input.slice);

  if (
    apps.api !== expected.api ||
    apps.web !== expected.web ||
    apps.mobile !== expected.mobile
  ) {
    return fail(`apps do not match slice ${input.slice}.`);
  }

  if (!apps.api && !apps.web && !apps.mobile) {
    return fail('At least one app must be enabled.');
  }

  if (apps.api) {
    if (!includes(DATABASES, input.database)) {
      return fail(`Invalid database: ${String(input.database)}.`);
    }
    if (!includes(AUTH_MODES, input.auth)) {
      return fail(`Invalid auth mode: ${String(input.auth)}.`);
    }
  }

  if ((apps.api || apps.web || apps.mobile) && !includes(PROTOCOLS, input.protocol)) {
    return fail(`Invalid protocol: ${String(input.protocol)}.`);
  }

  if (apps.web && !includes(WEB_FRAMEWORKS, input.webFramework)) {
    return fail(`Invalid web framework: ${String(input.webFramework)}.`);
  }

  if (input.httpClient !== undefined && !includes(HTTP_CLIENTS, input.httpClient)) {
    return fail(`Invalid HTTP client: ${String(input.httpClient)}.`);
  }

  if (
    input.authTtlMinutes !== undefined &&
    (typeof input.authTtlMinutes !== 'number' || input.authTtlMinutes <= 0)
  ) {
    return fail('authTtlMinutes must be a positive number.');
  }

  if (input.rsa !== undefined && typeof input.rsa !== 'boolean') {
    return fail('rsa must be a boolean.');
  }

  if (
    input.oauthStrategies !== undefined &&
    (!Array.isArray(input.oauthStrategies) ||
      input.oauthStrategies.some((item) => typeof item !== 'string'))
  ) {
    return fail('oauthStrategies must be an array of strings.');
  }

  if (
    !Array.isArray(input.contexts) ||
    input.contexts.some((item) => typeof item !== 'string')
  ) {
    return fail('contexts must be an array of strings.');
  }

  return ok('Config is valid.', input as unknown as NuadaConfig);
}
