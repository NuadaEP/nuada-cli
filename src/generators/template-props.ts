import { type NuadaConfig } from '../config';
import { toKebabCase } from '../naming';
import {
  defaultDatabaseUrl,
  isServerDatabase,
  prismaProvider,
  usesPrisma6,
} from './prisma';
import { GENERATED_VERSIONS } from './versions';

export interface TemplateProps extends Record<string, unknown> {
  name: string;
  packageName: string;
  scope: string;
  apps: NuadaConfig['apps'];
  slice: NuadaConfig['slice'];
  database?: NuadaConfig['database'];
  protocol: NonNullable<NuadaConfig['protocol']>;
  auth?: NuadaConfig['auth'];
  oauthStrategies: string[];
  authTtlMinutes: number;
  rsa: boolean;
  webFramework?: NuadaConfig['webFramework'];
  httpClient: NonNullable<NuadaConfig['httpClient']>;
  versions: typeof GENERATED_VERSIONS;
  isRest: boolean;
  isGraphql: boolean;
  isJwt: boolean;
  isOauth: boolean;
  isAuthNone: boolean;
  hasAuth: boolean;
  isNext: boolean;
  isReactWeb: boolean;
  isFetch: boolean;
  isAxios: boolean;
  hasUi: boolean;
  hasDatabase: boolean;
  isServerDatabase: boolean;
  usesPrisma6: boolean;
  prismaProvider?: string;
  databaseUrl?: string;
  prismaVersion: string;
}

export function buildTemplateProps(config: NuadaConfig): TemplateProps {
  const packageName = toKebabCase(config.name);
  const database = config.database;
  const protocol = config.protocol ?? 'rest';
  const auth = config.auth;
  const httpClient = config.httpClient ?? 'fetch';

  return {
    name: config.name,
    packageName,
    scope: `@${packageName}`,
    apps: config.apps,
    slice: config.slice,
    database,
    protocol,
    auth,
    oauthStrategies: config.oauthStrategies ?? [],
    authTtlMinutes: config.authTtlMinutes ?? 60,
    rsa: Boolean(config.rsa),
    webFramework: config.webFramework,
    httpClient,
    versions: GENERATED_VERSIONS,
    isRest: protocol === 'rest',
    isGraphql: protocol === 'graphql',
    isJwt: auth === 'jwt',
    isOauth: auth === 'oauth',
    isAuthNone: auth === 'none' || !auth,
    hasAuth: auth === 'jwt' || auth === 'oauth',
    isNext: config.webFramework === 'next',
    isReactWeb: config.webFramework === 'react',
    isFetch: httpClient === 'fetch',
    isAxios: httpClient === 'axios',
    hasUi: config.apps.web || config.apps.mobile,
    hasDatabase: Boolean(config.apps.api && database),
    isServerDatabase: database ? isServerDatabase(database) : false,
    usesPrisma6: database ? usesPrisma6(database) : false,
    prismaProvider: database ? prismaProvider(database) : undefined,
    databaseUrl: database ? defaultDatabaseUrl(database, packageName) : undefined,
    prismaVersion:
      database && usesPrisma6(database)
        ? GENERATED_VERSIONS.prisma6
        : GENERATED_VERSIONS.prisma7,
  };
}
