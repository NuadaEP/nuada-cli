import {
  type AuthMode,
  type Database,
  type HttpClient,
  type NuadaConfig,
  NUADA_CONFIG_VERSION,
  type Protocol,
  type Slice,
  type WebFramework,
} from './types';
import { appsFromSlice } from './slices';

export const DEFAULT_SLICE: Slice = 'full';
export const DEFAULT_DATABASE: Database = 'postgresql';
export const DEFAULT_PROTOCOL: Protocol = 'rest';
export const DEFAULT_AUTH: AuthMode = 'jwt';
export const DEFAULT_AUTH_TTL_MINUTES = 60;
export const DEFAULT_RSA = false;
export const DEFAULT_WEB_FRAMEWORK: WebFramework = 'next';
export const DEFAULT_HTTP_CLIENT: HttpClient = 'fetch';

export function createDefaultConfig(
  name: string,
  slice: Slice = DEFAULT_SLICE,
): NuadaConfig {
  const apps = appsFromSlice(slice);
  const config: NuadaConfig = {
    name,
    version: NUADA_CONFIG_VERSION,
    slice,
    apps,
    contexts: [],
    httpClient: DEFAULT_HTTP_CLIENT,
  };

  if (apps.api) {
    config.database = DEFAULT_DATABASE;
    config.protocol = DEFAULT_PROTOCOL;
    config.auth = DEFAULT_AUTH;
    config.authTtlMinutes = DEFAULT_AUTH_TTL_MINUTES;
    config.rsa = DEFAULT_RSA;
  }

  if (apps.web) {
    config.webFramework = DEFAULT_WEB_FRAMEWORK;
  }

  if ((apps.web || apps.mobile) && !apps.api) {
    config.protocol = DEFAULT_PROTOCOL;
  }

  return config;
}
