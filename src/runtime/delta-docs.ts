import fs from 'node:fs';
import path from 'node:path';

export function writeDeltaDocs(
  projectRoot: string,
  command: string,
  message: string,
  files: string[],
): void {
  const target = path.join(projectRoot, 'docs/llm/last-delta.md');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const unique = [...new Set(files)].sort();
  const body = [
    '# Last generation delta',
    '',
    `Command: \`${command}\``,
    '',
    message,
    '',
    'Changed files:',
    '',
    ...(unique.length > 0 ? unique.map((file) => `- \`${file}\``) : ['- none']),
    '',
    'Read `nuada.manifest.json` for the current project map. Edit only domain rules the generator does not cover.',
    '',
  ].join('\n');
  fs.writeFileSync(target, body, 'utf8');
}
