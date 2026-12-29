import fs from 'node:fs';
import path from 'node:path';

import { fail, ok, type Processor } from '../shared/domain';
import { teach } from '../runtime/teach';
import { NUADA_CONFIG_FILENAME, type NuadaConfig } from './types';
import { validateNuadaConfig } from './validate';

export function configPath(projectRoot: string): string {
  return path.join(projectRoot, NUADA_CONFIG_FILENAME);
}

export function findProjectRoot(startDir: string): Processor<string> {
  let current = path.resolve(startDir);

  while (true) {
    if (fs.existsSync(configPath(current))) {
      return ok('Project root found.', current);
    }

    const parent = path.dirname(current);
    if (parent === current) {
      return fail(
        teach(
          `Could not find ${NUADA_CONFIG_FILENAME}. Run this command inside a Nuada project.`,
          'nuada new my-app --yes --full',
          'cd my-app && nuada make:scaffold billing invoice amount:number',
        ),
      );
    }

    current = parent;
  }
}

export function readNuadaConfig(projectRoot: string): Processor<NuadaConfig> {
  const filePath = configPath(projectRoot);

  if (!fs.existsSync(filePath)) {
    return fail(`Missing ${NUADA_CONFIG_FILENAME} in ${projectRoot}.`);
  }

  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return validateNuadaConfig(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail(`Could not read ${NUADA_CONFIG_FILENAME}: ${message}`);
  }
}

export function writeNuadaConfig(
  projectRoot: string,
  config: NuadaConfig,
): Processor<NuadaConfig> {
  const validated = validateNuadaConfig(config);
  if (!validated.success || !validated.data.data) {
    return validated;
  }

  fs.mkdirSync(projectRoot, { recursive: true });
  fs.writeFileSync(
    configPath(projectRoot),
    `${JSON.stringify(validated.data.data, null, 2)}\n`,
    'utf8',
  );

  return ok('Config written.', validated.data.data);
}
