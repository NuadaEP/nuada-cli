import fs from 'node:fs';
import path from 'node:path';

import { fail, ok, type Processor } from '../../shared/domain';

export function readProjectFile(
  projectRoot: string,
  relative: string,
): string | undefined {
  const filePath = path.join(projectRoot, relative);
  if (!fs.existsSync(filePath)) {
    return undefined;
  }
  return fs.readFileSync(filePath, 'utf8');
}

export function writeProjectFile(
  projectRoot: string,
  relative: string,
  contents: string,
): Processor<string> {
  const destination = path.join(projectRoot, relative);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, contents, 'utf8');
  return ok('File written.', destination);
}

export function ensureContains(
  projectRoot: string,
  relative: string,
  needle: string,
  insertion: string,
  mode: 'append' | 'prepend' = 'append',
): Processor<string> {
  const current = readProjectFile(projectRoot, relative);
  if (current === undefined) {
    return fail(`Missing ${relative}.`);
  }

  if (current.includes(needle)) {
    return ok('Already present.', relative);
  }

  const next =
    mode === 'append' ? `${current.trimEnd()}\n${insertion}` : `${insertion}${current}`;
  return writeProjectFile(
    projectRoot,
    relative,
    next.endsWith('\n') ? next : `${next}\n`,
  );
}

export function replaceIfPresent(
  projectRoot: string,
  relative: string,
  search: string,
  replacement: string,
): Processor<string> {
  const current = readProjectFile(projectRoot, relative);
  if (current === undefined) {
    return fail(`Missing ${relative}.`);
  }

  if (!current.includes(search)) {
    return ok('Pattern not found.', relative);
  }

  return writeProjectFile(projectRoot, relative, current.replace(search, replacement));
}

export function addJsonDependency(
  projectRoot: string,
  relativePackageJson: string,
  section: 'dependencies' | 'devDependencies',
  name: string,
  version: string,
): Processor<string> {
  const current = readProjectFile(projectRoot, relativePackageJson);
  if (current === undefined) {
    return fail(`Missing ${relativePackageJson}.`);
  }

  const parsed = JSON.parse(current) as Record<string, unknown>;
  const deps = {
    ...((parsed[section] as Record<string, string> | undefined) ?? {}),
  };

  if (deps[name] === version) {
    return ok('Dependency already present.', relativePackageJson);
  }

  deps[name] = version;
  parsed[section] = Object.fromEntries(
    Object.entries(deps).sort(([left], [right]) => left.localeCompare(right)),
  );

  return writeProjectFile(
    projectRoot,
    relativePackageJson,
    `${JSON.stringify(parsed, null, 2)}\n`,
  );
}

export function removeJsonDependency(
  projectRoot: string,
  relativePackageJson: string,
  section: 'dependencies' | 'devDependencies',
  name: string,
): Processor<string> {
  const current = readProjectFile(projectRoot, relativePackageJson);
  if (current === undefined) {
    return fail(`Missing ${relativePackageJson}.`);
  }

  const parsed = JSON.parse(current) as Record<string, unknown>;
  const deps = {
    ...((parsed[section] as Record<string, string> | undefined) ?? {}),
  };

  if (!(name in deps)) {
    return ok('Dependency already absent.', relativePackageJson);
  }

  delete deps[name];
  parsed[section] = deps;

  return writeProjectFile(
    projectRoot,
    relativePackageJson,
    `${JSON.stringify(parsed, null, 2)}\n`,
  );
}

export function listFiles(
  projectRoot: string,
  relativeDir: string,
  suffix: string,
): string[] {
  const directory = path.join(projectRoot, relativeDir);
  if (!fs.existsSync(directory)) {
    return [];
  }

  return fs
    .readdirSync(directory)
    .filter((entry) => entry.endsWith(suffix))
    .sort();
}

export function listDirectories(projectRoot: string, relativeDir: string): string[] {
  const directory = path.join(projectRoot, relativeDir);
  if (!fs.existsSync(directory)) {
    return [];
  }

  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}
