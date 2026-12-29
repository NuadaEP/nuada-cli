import fs from 'node:fs';
import path from 'node:path';

import { type NuadaConfig } from '../config';
import { buildTemplateProps } from '../generators/template-props';
import { renderTemplate } from '../pipeline';
import { templatesDir } from '../runtime/paths';
import { fail, ok, type Processor } from '../shared/domain';
import { installProjectSkills } from '../skills';

function writeFile(projectRoot: string, target: string, contents: string): void {
  const destination = path.join(projectRoot, target);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, contents, 'utf8');
}

function renderSupport(
  projectRoot: string,
  template: string,
  target: string,
  props: Record<string, unknown>,
): Processor {
  const rendered = renderTemplate(templatesDir(), template, props);
  if (!rendered.success || rendered.data.data === undefined) {
    return fail(rendered.data.message);
  }
  writeFile(projectRoot, target, rendered.data.data);
  return ok(`Wrote ${target}.`);
}

function copyQualityScripts(projectRoot: string): Processor {
  const source = path.join(templatesDir(), 'support', 'quality');
  if (!fs.existsSync(source)) {
    return fail(`Quality scripts missing: ${source}`);
  }

  const destination = path.join(projectRoot, 'scripts', 'quality');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(source, destination, { recursive: true });
  return ok('Quality scripts copied.');
}

export function installProjectSupport(
  projectRoot: string,
  config: NuadaConfig,
): Processor<{ skills: string[] }> {
  const skills = installProjectSkills(projectRoot, config);
  if (!skills.success || !skills.data.data) {
    return fail(skills.data.message);
  }

  const props = buildTemplateProps(config);
  const files: Array<[string, string]> = [
    ['support/github/ci.yml.ejs', '.github/workflows/ci.yml'],
    ['support/agents.md.ejs', 'AGENTS.md'],
    ['support/nuada-architecture.mdc.ejs', '.cursor/rules/nuada-architecture.mdc'],
    ['support/llm-commands.md.ejs', 'docs/llm/commands.md'],
    ['support/quality-config.json.ejs', 'quality/config.json'],
    ['support/quality-baseline.json.ejs', 'quality/baseline.json'],
  ];

  for (const [template, target] of files) {
    const written = renderSupport(projectRoot, template, target, props);
    if (!written.success) {
      return fail(written.data.message);
    }
  }

  const copied = copyQualityScripts(projectRoot);
  if (!copied.success) {
    return fail(copied.data.message);
  }

  return ok('Project support installed.', { skills: skills.data.data });
}
