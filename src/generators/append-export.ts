import fs from 'node:fs';
import path from 'node:path';

import { fail, ok, type Processor } from '../shared/domain';

export function appendExport(
  projectRoot: string,
  relativeFile: string,
  statement: string,
): Processor<string> {
  const filePath = path.join(projectRoot, relativeFile);

  if (!fs.existsSync(filePath)) {
    return fail(`Missing ${relativeFile}.`);
  }

  const current = fs.readFileSync(filePath, 'utf8');
  if (current.includes(statement)) {
    return ok('Export already present.', filePath);
  }

  const next = `${current.replace(/\s*$/, '')}\n${statement}\n`;
  fs.writeFileSync(filePath, next, 'utf8');
  return ok('Export appended.', filePath);
}
