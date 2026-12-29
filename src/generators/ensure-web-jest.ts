import fs from 'node:fs';
import path from 'node:path';

import { fail, ok, type Processor } from '../shared/domain';

const JEST_TSCONFIG = `{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "jsx": "react-jsx"
  }
}
`;

export function ensureWebJestJsx(projectRoot: string): Processor<void> {
  const tsconfigPath = path.join(projectRoot, 'apps/web/tsconfig.jest.json');
  const jestPath = path.join(projectRoot, 'apps/web/jest.config.cjs');

  if (!fs.existsSync(jestPath)) {
    return fail('Missing apps/web/jest.config.cjs.');
  }

  if (!fs.existsSync(tsconfigPath)) {
    fs.writeFileSync(tsconfigPath, JEST_TSCONFIG, 'utf8');
  }

  const current = fs.readFileSync(jestPath, 'utf8');
  if (current.includes('tsconfig.jest.json')) {
    return ok('Web Jest JSX transform already configured.');
  }

  const next = current.replace(/module\.exports = \{/, () => {
    return `module.exports = {
  transform: {
    '^.+\\\\.tsx?$': ['ts-jest', { tsconfig: 'tsconfig.jest.json' }],
  },`;
  });

  if (next === current) {
    return fail('Could not update apps/web/jest.config.cjs for TSX tests.');
  }

  fs.writeFileSync(jestPath, next, 'utf8');
  return ok('Web Jest JSX transform configured.');
}
