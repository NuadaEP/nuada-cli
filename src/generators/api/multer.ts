import { fail, ok, type Processor } from '../../shared/domain';
import { buildTemplateProps } from '../template-props';
import { GENERATED_VERSIONS } from '../versions';
import { addJsonDependency } from './patch';
import { loadProject, requireApi } from './project';
import { fileAction, runApiGeneration } from './run';

export const MULTER_MIME_CHOICES = [
  'pdf',
  'jpg',
  'png',
  'xml',
  'json',
  'svg',
  'all',
] as const;

const MIME_MAP: Record<string, string[]> = {
  pdf: ['application/pdf'],
  jpg: ['image/jpeg'],
  png: ['image/png'],
  xml: ['application/xml', 'text/xml'],
  json: ['application/json'],
  svg: ['image/svg+xml'],
};

export interface MulterOptions {
  cardinality: 'single' | 'array';
  mime: string[];
  maxSizeBytes?: number;
}

export function parseMaxSize(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }

  const match = value
    .trim()
    .toLowerCase()
    .match(/^(\d+(?:\.\d+)?)(b|kb|mb|gb)?$/);
  if (!match) {
    return undefined;
  }

  const amount = Number(match[1]);
  const unit = match[2] ?? 'b';
  const factor =
    unit === 'gb' ? 1024 ** 3 : unit === 'mb' ? 1024 ** 2 : unit === 'kb' ? 1024 : 1;
  return Math.round(amount * factor);
}

export function resolveMimeTypes(mime: string[]): string[] {
  if (mime.includes('all') || mime.length === 0) {
    return [];
  }

  return [...new Set(mime.flatMap((item) => MIME_MAP[item] ?? []))];
}

export async function generateMulter(input: {
  options: MulterOptions;
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const api = requireApi(project.data.data.config, 'make:multer');
  if (!api.success) {
    return fail(api.data.message);
  }

  const { root, config } = project.data.data;
  const props = {
    ...buildTemplateProps(config),
    cardinality: input.options.cardinality,
    mimeTypes: resolveMimeTypes(input.options.mime),
    maxSizeBytes: input.options.maxSizeBytes,
  };

  return runApiGeneration({
    projectRoot: root,
    message: 'Generated multer upload middleware.',
    actions: [
      fileAction(
        'make/multer/upload.ts.ejs',
        'apps/api/src/shared/http/upload.ts',
        props,
        {
          template: 'make/multer/upload.test.ts.ejs',
          target: 'apps/api/test/shared/http/upload.test.ts',
        },
      ),
    ],
    after: () => {
      const multer = addJsonDependency(
        root,
        'apps/api/package.json',
        'dependencies',
        'multer',
        GENERATED_VERSIONS.multer,
      );
      if (!multer.success) {
        return multer;
      }

      const types = addJsonDependency(
        root,
        'apps/api/package.json',
        'devDependencies',
        '@types/multer',
        GENERATED_VERSIONS.multerTypes,
      );
      if (!types.success) {
        return types;
      }

      return ok('Multer wiring completed.');
    },
  });
}
