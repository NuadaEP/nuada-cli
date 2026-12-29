import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { build } from 'gluegun';

import { findProjectRoot } from './config';
import { afterSuccessfulGeneration } from './runtime/after-generation';
import {
  beginGenerationSession,
  getGenerationSession,
  isMakeOrRecipeCommand,
  recordCommandResult,
  recordSessionFiles,
  stripSessionFlags,
} from './runtime/generation-session';
import { commandArgsFromArgv, maybePrintCommandHelp } from './runtime/help';
import {
  copyProjectTree,
  diffSnapshots,
  snapshotProject,
} from './runtime/project-snapshot';
import { teach } from './runtime/teach';

function argvPrefix(argv: string[] | ArrayLike<string>): string[] {
  const raw = Array.isArray(argv) ? [...argv] : Array.from(argv);
  if (raw.length >= 1 && /(^|[\\/])node(\.exe)?$/.test(raw[0] ?? '')) {
    return raw.slice(0, 2);
  }
  return [];
}

function createCli() {
  return build()
    .brand('nuada')
    .src(__dirname)
    .plugins('./node_modules', { matching: 'nuada-*', hidden: true })
    .help()
    .version()
    .create();
}

function printSessionJson(): void {
  const session = getGenerationSession();
  console.log(
    JSON.stringify(
      {
        success: session.success,
        command: session.command,
        message: session.message,
        dryRun: session.dryRun,
        files: session.files,
        diffs: session.diffs,
      },
      null,
      2,
    ),
  );
}

function failDryRun(message: string): void {
  recordCommandResult(false, message);
  process.exitCode = 1;
  if (getGenerationSession().json) {
    printSessionJson();
    return;
  }
  console.error(message);
}

async function runDry(
  cli: ReturnType<typeof createCli>,
  argv: string[],
): Promise<void> {
  const root = findProjectRoot(process.cwd());
  if (!root.success || !root.data.data) {
    failDryRun(
      teach(
        root.data.message,
        'nuada new my-app --yes --full',
        'cd my-app && nuada make:scaffold billing invoice amount:number --dry-run',
      ),
    );
    return;
  }

  const projectRoot = root.data.data;
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-dry-run-'));
  const originalCwd = process.cwd();
  copyProjectTree(projectRoot, tempRoot);
  const before = snapshotProject(projectRoot);

  try {
    process.chdir(tempRoot);
    await cli.run(argv);
  } finally {
    process.chdir(originalCwd);
  }

  const diffs = diffSnapshots(before, snapshotProject(tempRoot));
  recordSessionFiles(
    diffs.map((diff) => diff.path),
    diffs,
  );
  fs.rmSync(tempRoot, { recursive: true, force: true });

  const session = getGenerationSession();
  if (session.json) {
    printSessionJson();
    return;
  }

  console.log(session.message || 'Dry run completed. No files were written.');
  for (const diff of diffs) {
    console.log(`${diff.status}: ${diff.path}`);
  }
}

async function run(argv: string[] | ArrayLike<string>): Promise<unknown> {
  const args = commandArgsFromArgv(argv);
  if (maybePrintCommandHelp(args)) {
    return;
  }

  const session = beginGenerationSession(args);
  const nextArgv = [...argvPrefix(argv), ...stripSessionFlags(args)];
  process.argv = stripSessionFlags(process.argv);
  const cli = createCli();

  if (session.dryRun && isMakeOrRecipeCommand(session.command)) {
    await runDry(cli, nextArgv);
    return;
  }

  const found = findProjectRoot(process.cwd());
  const projectRoot = found.success ? found.data.data : undefined;
  const before =
    projectRoot && (session.json || isMakeOrRecipeCommand(session.command))
      ? snapshotProject(projectRoot)
      : undefined;

  const result = await cli.run(nextArgv);

  if (projectRoot && before) {
    const diffs = diffSnapshots(before, snapshotProject(projectRoot));
    recordSessionFiles(
      diffs.map((diff) => diff.path),
      diffs,
    );
    if (getGenerationSession().success) {
      afterSuccessfulGeneration(projectRoot);
    }
  }

  if (getGenerationSession().json) {
    printSessionJson();
  }

  return result;
}

module.exports = { run };

if (require.main === module) {
  void run(process.argv);
}
