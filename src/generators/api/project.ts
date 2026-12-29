import { findProjectRoot, readNuadaConfig, type NuadaConfig } from '../../config';
import { teach } from '../../runtime/teach';
import { fail, ok, type Processor } from '../../shared/domain';

export interface LoadedProject {
  root: string;
  config: NuadaConfig;
}

export function loadProject(cwd = process.cwd()): Processor<LoadedProject> {
  const root = findProjectRoot(cwd);
  if (!root.success || !root.data.data) {
    return fail(root.data.message);
  }

  const config = readNuadaConfig(root.data.data);
  if (!config.success || !config.data.data) {
    return fail(config.data.message);
  }

  return ok('Project loaded.', { root: root.data.data, config: config.data.data });
}

export function requireApi(config: NuadaConfig, command: string): Processor<true> {
  if (!config.apps.api) {
    return fail(
      teach(
        `${command} requires apps.api in nuada.config.json.`,
        'create a project that includes the API slice',
        'nuada new my-app --yes --api-only --database sqlite',
      ),
    );
  }

  return ok('API app is present.', true);
}

export function requireSdk(config: NuadaConfig, command: string): Processor<true> {
  if (!config.apps.api && !config.apps.web && !config.apps.mobile) {
    return fail(
      teach(
        `${command} requires a generated Nuada project.`,
        'nuada new my-app --yes --full',
        'cd my-app && nuada make:http --fetch',
      ),
    );
  }

  return ok('SDK destination is available.', true);
}
