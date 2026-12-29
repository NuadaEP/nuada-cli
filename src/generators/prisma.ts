import { type Database } from '../config';

export const SERVER_DATABASES: readonly Database[] = [
  'postgresql',
  'mysql',
  'sqlserver',
  'mongodb',
  'cockroachdb',
];

export function isServerDatabase(database: Database): boolean {
  return SERVER_DATABASES.includes(database);
}

export function usesPrisma6(database: Database): boolean {
  return database === 'mongodb';
}

export function prismaProvider(database: Database): string {
  return database;
}

export function defaultDatabaseUrl(database: Database, projectName: string): string {
  switch (database) {
    case 'postgresql':
      return `postgresql://nuada:nuada@localhost:5432/${projectName}`;
    case 'cockroachdb':
      return `postgresql://root@localhost:26257/${projectName}?sslmode=disable`;
    case 'mysql':
      return `mysql://nuada:nuada@localhost:3306/${projectName}`;
    case 'sqlite':
      return 'file:./prisma/dev.db';
    case 'sqlserver':
      return 'sqlserver://localhost:1433;database=nuada;user=sa;password=Nuada_local_1;encrypt=true;trustServerCertificate=true';
    case 'mongodb':
      return `mongodb://localhost:27017/${projectName}`;
  }
}
