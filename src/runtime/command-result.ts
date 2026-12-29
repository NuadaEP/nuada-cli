import { type GluegunToolbox } from 'gluegun';

import { type Processor } from '../shared/domain';
import { makeGetPromptCommunication } from '../shared/providers';
import { afterSuccessfulGeneration } from './after-generation';
import { getGenerationSession, recordCommandResult } from './generation-session';

export function reportProcessor(
  toolbox: GluegunToolbox,
  result: Processor<unknown>,
): Processor<unknown> {
  recordCommandResult(result.success, result.data.message);

  if (!getGenerationSession().json) {
    const communicate = makeGetPromptCommunication(toolbox);
    communicate.execute({
      type: result.success ? 'success' : 'error',
      message: result.data.message,
    });
  }

  if (!result.success) {
    process.exitCode = 1;
    return result;
  }

  if (!getGenerationSession().dryRun) {
    afterSuccessfulGeneration();
  }

  return result;
}

export function pendingGeneration(command: string): Processor<never> {
  return {
    success: false,
    data: {
      message: `${command} parsed successfully. Artifact generation lands in a later Nuada CLI v2 change.`,
    },
  };
}
