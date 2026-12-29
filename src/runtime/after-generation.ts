import { findProjectRoot } from '../config';
import { rebuildManifest } from '../manifest/rebuild';
import { writeDeltaDocs } from './delta-docs';
import { getGenerationSession, isMakeOrRecipeCommand } from './generation-session';

export function afterSuccessfulGeneration(cwd = process.cwd()): void {
  const root = findProjectRoot(cwd);
  if (!root.success || !root.data.data) {
    return;
  }

  rebuildManifest(root.data.data);

  const session = getGenerationSession();
  if (!isMakeOrRecipeCommand(session.command)) {
    return;
  }

  writeDeltaDocs(
    root.data.data,
    session.command,
    session.message,
    session.files.length > 0 ? session.files : session.diffs.map((diff) => diff.path),
  );
}
