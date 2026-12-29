import path from 'node:path';

import { type NuadaConfig, readNuadaConfig, writeNuadaConfig } from '../config';
import { type Actions, fail, ok, type Processor } from '../shared/domain';
import { lintProject } from './lint';
import { renderTemplate, writeRenderedFile } from './render';

export interface GenerationRequest {
  projectRoot: string;
  templatesDir: string;
  actions: Actions;
  requireConfig?: boolean;
  config?: NuadaConfig;
  validate?: (config: NuadaConfig | undefined) => Processor<unknown>;
  updateConfig?: (config: NuadaConfig) => NuadaConfig;
  lint?: boolean;
}

export interface GenerationResult {
  files: string[];
  config?: NuadaConfig;
}

function templatesRoot(templatesDir: string): string {
  return path.resolve(templatesDir);
}

export async function runGenerationPipeline(
  request: GenerationRequest,
): Promise<Processor<GenerationResult>> {
  const files: string[] = [];
  let config = request.config;

  if (request.requireConfig !== false) {
    const loaded = readNuadaConfig(request.projectRoot);
    if (!loaded.success || !loaded.data.data) {
      return fail(loaded.data.message);
    }
    config = loaded.data.data;
  }

  if (request.validate) {
    const validation = request.validate(config);
    if (!validation.success) {
      return fail(validation.data.message);
    }
  }

  const templatesDir = templatesRoot(request.templatesDir);

  for (const action of request.actions) {
    const rendered = renderTemplate(templatesDir, action.template, action.props);
    if (!rendered.success || rendered.data.data === undefined) {
      return fail(rendered.data.message);
    }

    const written = writeRenderedFile(
      request.projectRoot,
      action.target,
      rendered.data.data,
    );
    if (!written.success || !written.data.data) {
      return fail(written.data.message);
    }
    files.push(action.target);

    if (action.test) {
      const renderedTest = renderTemplate(
        templatesDir,
        action.test.template,
        action.test.props ?? action.props,
      );
      if (!renderedTest.success || renderedTest.data.data === undefined) {
        return fail(renderedTest.data.message);
      }

      const writtenTest = writeRenderedFile(
        request.projectRoot,
        action.test.target,
        renderedTest.data.data,
      );
      if (!writtenTest.success) {
        return fail(writtenTest.data.message);
      }
      files.push(action.test.target);
    }
  }

  if (request.updateConfig) {
    if (!config) {
      return fail('Cannot update config before it exists.');
    }

    const nextConfig = request.updateConfig(config);
    const saved = writeNuadaConfig(request.projectRoot, nextConfig);
    if (!saved.success || !saved.data.data) {
      return fail(saved.data.message);
    }
    config = saved.data.data;
  } else if (config && request.requireConfig === false) {
    const saved = writeNuadaConfig(request.projectRoot, config);
    if (!saved.success || !saved.data.data) {
      return fail(saved.data.message);
    }
    config = saved.data.data;
  }

  if (request.lint) {
    const linted = lintProject(request.projectRoot);
    if (!linted.success) {
      return fail(linted.data.message);
    }
  }

  return ok('Generation completed.', { files, config });
}
