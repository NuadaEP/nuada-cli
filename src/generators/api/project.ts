import { findProjectRoot, readNuadaConfig, type NuadaConfig } from '../../config';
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
    return fail(`${command} requires apps.api in nuada.config.json.`);
  }

  return ok('API app is present.', true);
}

export function requireSdk(config: NuadaConfig, command: string): Processor<true> {
  if (!config.apps.api && !config.apps.web && !config.apps.mobile) {
    return fail(`${command} requires a generated Nuada project.`);
  }

  return ok('SDK destination is available.', true);
}
