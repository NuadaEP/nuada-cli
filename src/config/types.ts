export const NUADA_CONFIG_FILENAME = 'nuada.config.json';
export const NUADA_CONFIG_VERSION = 2;

export const DATABASES = [
  'postgresql',
  'mysql',
  'sqlite',
  'sqlserver',
  'mongodb',
  'cockroachdb',
] as const;

export const PROTOCOLS = ['rest', 'graphql'] as const;
export const AUTH_MODES = ['jwt', 'oauth', 'none'] as const;
export const WEB_FRAMEWORKS = ['next', 'react'] as const;
export const HTTP_CLIENTS = ['fetch', 'axios'] as const;
export const SLICES = [
  'full',
  'api-only',
  'web-only',
  'mobile-only',
  'api-web',
  'api-mobile',
  'mobile-web',
] as const;

export type Database = (typeof DATABASES)[number];
export type Protocol = (typeof PROTOCOLS)[number];
export type AuthMode = (typeof AUTH_MODES)[number];
export type WebFramework = (typeof WEB_FRAMEWORKS)[number];
export type HttpClient = (typeof HTTP_CLIENTS)[number];
export type Slice = (typeof SLICES)[number];

export interface NuadaApps {
  api: boolean;
  web: boolean;
  mobile: boolean;
}

export interface NuadaConfig {
  name: string;
  version: typeof NUADA_CONFIG_VERSION;
  slice: Slice;
  apps: NuadaApps;
  database?: Database;
  protocol?: Protocol;
  auth?: AuthMode;
  oauthStrategies?: string[];
  authTtlMinutes?: number;
  rsa?: boolean;
  webFramework?: WebFramework;
  httpClient?: HttpClient;
  contexts: string[];
}

export interface SliceApps {
  slice: Slice;
  apps: NuadaApps;
}
