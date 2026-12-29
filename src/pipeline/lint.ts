import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { ok, type Processor } from '../shared/domain';

export function lintProject(projectRoot: string): Processor<void> {
  const packageJsonPath = path.join(projectRoot, 'package.json');

  if (!fs.existsSync(packageJsonPath)) {
    return ok('Lint skipped: package.json not found.');
  }

  try {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as {
      scripts?: Record<string, string>;
    };

    if (!pkg.scripts?.lint) {
      return ok('Lint skipped: no lint script.');
    }
  } catch {
    return ok('Lint skipped: package.json could not be read.');
  }

  const result = spawnSync('pnpm', ['lint'], {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: false,
  });

  if (result.status !== 0) {
    return {
      success: false,
      data: { message: 'Lint failed after generation.' },
    };
  }

  return ok('Lint completed.');
}
