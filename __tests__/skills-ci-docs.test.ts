import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const cli = path.join(__dirname, '..', 'bin', 'nuada');

function generate(args: string[], cwd: string) {
  return spawnSync(process.execPath, [cli, 'new', ...args], {
    encoding: 'utf8',
    cwd,
  });
}

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-support-'));
}

describe('generated skills, ci, and llm docs', () => {
  it('installs api skills, ci, and agents.md for api-only', () => {
    const cwd = tempDir();
    const result = generate(
      ['ledger', '--yes', '--api-only', '--database', 'sqlite'],
      cwd,
    );
    expect(result.status).toBe(0);

    const root = path.join(cwd, 'ledger');
    expect(fs.existsSync(path.join(root, '.agents/skills/nuada-cli/SKILL.md'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(root, '.agents/skills/nuada-api/SKILL.md'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(root, '.agents/skills/nuada-web'))).toBe(false);
    expect(fs.existsSync(path.join(root, '.cursor/skills/nuada-cli/SKILL.md'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(root, 'skills-lock.json'))).toBe(true);
    expect(fs.existsSync(path.join(root, '.github/workflows/ci.yml'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'quality/baseline.json'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'scripts/quality/regras.mjs'))).toBe(true);
    expect(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8')).toContain(
      'nuada-cli',
    );
    expect(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8')).toContain(
      'nuada-api',
    );
    expect(
      fs.readFileSync(path.join(root, '.cursor/rules/nuada-architecture.mdc'), 'utf8'),
    ).toContain('apps/api/src/context');

    const lock = JSON.parse(
      fs.readFileSync(path.join(root, 'skills-lock.json'), 'utf8'),
    );
    expect(lock.version).toBe(1);
    expect(lock.skills['nuada-cli'].computedHash).toHaveLength(64);
    expect(
      fs.readFileSync(path.join(root, 'packages/database/test/index.test.ts'), 'utf8'),
    ).toContain("from '../src/index'");
    expect(
      fs.readFileSync(path.join(root, 'packages/database/jest.config.cjs'), 'utf8'),
    ).toContain('!src/generated/**');
    expect(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).toContain(
      '"tar": "7.5.24"',
    );
    expect(fs.readFileSync(path.join(root, 'quality/config.json'), 'utf8')).toContain(
      'packages/database/src/generated/',
    );
  });

  it('installs next and mobile skills on a full project', () => {
    const cwd = tempDir();
    const result = generate(['harbor', '--yes', '--full'], cwd);
    expect(result.status).toBe(0);

    const root = path.join(cwd, 'harbor');
    expect(fs.existsSync(path.join(root, '.agents/skills/nuada-web/SKILL.md'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(root, '.agents/skills/nuada-mobile/SKILL.md'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(root, '.agents/skills/nextjs/SKILL.md'))).toBe(true);
    expect(fs.existsSync(path.join(root, '.agents/skills/shadcn/SKILL.md'))).toBe(true);
    expect(
      fs.existsSync(path.join(root, '.agents/skills/prisma-postgres/SKILL.md')),
    ).toBe(true);
    expect(fs.readFileSync(path.join(root, 'docs/llm/commands.md'), 'utf8')).toContain(
      'nuada make:page --web',
    );
  });

  it('skips next on a react web-only project', () => {
    const cwd = tempDir();
    const result = generate(
      ['studio', '--yes', '--web-only', '--react', '--protocol', 'graphql'],
      cwd,
    );
    expect(result.status).toBe(0);

    const root = path.join(cwd, 'studio');
    expect(fs.existsSync(path.join(root, '.agents/skills/nuada-web/SKILL.md'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(root, '.agents/skills/nextjs'))).toBe(false);
    expect(fs.existsSync(path.join(root, '.agents/skills/nuada-api'))).toBe(false);
  });
});
