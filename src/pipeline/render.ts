import fs from 'node:fs';
import path from 'node:path';
import ejs from 'ejs';

import { fail, ok, type Processor } from '../shared/domain';

export function renderTemplate(
  templatesDir: string,
  template: string,
  props: Record<string, unknown> = {},
): Processor<string> {
  const templatePath = path.join(templatesDir, template);

  if (!fs.existsSync(templatePath)) {
    return fail(`Template not found: ${template}`);
  }

  try {
    const source = fs.readFileSync(templatePath, 'utf8');
    const rendered = ejs.render(source, { props }, { filename: templatePath });
    return ok('Template rendered.', rendered);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail(`Could not render ${template}: ${message}`);
  }
}

export function writeRenderedFile(
  projectRoot: string,
  target: string,
  contents: string,
): Processor<string> {
  const destination = path.join(projectRoot, target);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, contents, 'utf8');
  return ok('File written.', destination);
}
