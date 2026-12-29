import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { type NuadaConfig } from '../config';
import { templatesDir } from '../runtime/paths';
import { fail, ok, type Processor } from '../shared/domain';
import { CLI_COMMAND_SKILLS, skillsForConfig, type SkillSource } from './catalog';

export interface SkillsLock {
  version: 1;
  skills: Record<
    string,
    {
      source: string;
      sourceType: string;
      skillPath: string;
      computedHash: string;
    }
  >;
}

function skillRoot(skill: SkillSource): string {
  const folder = skill.kind === 'nuada' ? 'skills' : 'vendor-skills';
  return path.join(templatesDir(), folder, skill.name);
}

function hashSkill(skillDir: string): string {
  const skillFile = path.join(skillDir, 'SKILL.md');
  return createHash('sha256').update(fs.readFileSync(skillFile)).digest('hex');
}

function copySkill(skill: SkillSource, destinationRoot: string): Processor<string> {
  const source = skillRoot(skill);
  if (!fs.existsSync(path.join(source, 'SKILL.md'))) {
    return fail(`Skill source missing: ${skill.name}`);
  }

  const destination = path.join(destinationRoot, skill.name);
  fs.rmSync(destination, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(source, destination, { recursive: true });
  return ok('Skill copied.', hashSkill(destination));
}

function writeLock(
  projectRoot: string,
  skills: SkillSource[],
  hashes: Record<string, string>,
): void {
  const lock: SkillsLock = { version: 1, skills: {} };
  for (const skill of skills) {
    lock.skills[skill.name] = {
      source: skill.source,
      sourceType: skill.sourceType,
      skillPath: skill.skillPath,
      computedHash: hashes[skill.name] ?? '',
    };
  }
  fs.writeFileSync(
    path.join(projectRoot, 'skills-lock.json'),
    `${JSON.stringify(lock, null, 2)}\n`,
    'utf8',
  );
}

function installSkillSet(
  projectRoot: string,
  skills: SkillSource[],
): Processor<string[]> {
  const agentsRoot = path.join(projectRoot, '.agents', 'skills');
  const cursorRoot = path.join(projectRoot, '.cursor', 'skills');
  fs.mkdirSync(agentsRoot, { recursive: true });
  fs.mkdirSync(cursorRoot, { recursive: true });

  const hashes: Record<string, string> = {};
  const installed: string[] = [];

  for (const skill of skills) {
    const copied = copySkill(skill, agentsRoot);
    if (!copied.success || !copied.data.data) {
      return fail(copied.data.message);
    }
    hashes[skill.name] = copied.data.data;

    const cursorDest = path.join(cursorRoot, skill.name);
    fs.rmSync(cursorDest, { recursive: true, force: true });
    fs.cpSync(path.join(agentsRoot, skill.name), cursorDest, { recursive: true });
    installed.push(skill.name);
  }

  writeLock(projectRoot, skills, hashes);
  return ok('Skills installed.', installed);
}

export function installProjectSkills(
  projectRoot: string,
  config: NuadaConfig,
): Processor<string[]> {
  return installSkillSet(projectRoot, skillsForConfig(config));
}

export function installCliSkills(cliRoot: string): Processor<string[]> {
  return installSkillSet(cliRoot, CLI_COMMAND_SKILLS);
}
