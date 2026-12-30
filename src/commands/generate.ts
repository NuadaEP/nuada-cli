import { type GluegunToolbox } from 'gluegun';

import { loadProject } from '../generators/api/project';
import { executeGeneratePlan } from '../generators/run-generate';
import { collectGeneratePlan } from '../prompts/generate';
import { reportProcessor } from '../runtime/command-result';
import { getGenerationSession } from '../runtime/generation-session';
import { gluegunAsk, wantsYes } from '../runtime/gluegun-ask';
import { teach } from '../runtime/teach';
import { fail } from '../shared/domain';

function interactiveBlockedMessage(): string {
  return teach(
    'nuada generate is interactive and needs a terminal.',
    'run recipe:* or make:* with flags, or start nuada generate in a terminal',
    'nuada recipe:crud billing invoice amount:number',
  );
}

module.exports = {
  name: 'generate',
  description: 'Ask what to create and run the matching recipe or make command',
  run: async (toolbox: GluegunToolbox) => {
    const options = toolbox.parameters.options as Record<string, unknown>;
    const extras = (toolbox.parameters.array ?? []).filter(
      (item) => typeof item === 'string' && item.trim() !== '',
    );

    if (wantsYes(options) || getGenerationSession().json || extras.length > 0) {
      return reportProcessor(
        toolbox,
        fail(
          teach(
            'nuada generate is the interactive menu for humans.',
            'call recipe:* or make:* with flags instead of generate',
            'nuada recipe:crud billing invoice amount:number',
          ),
        ),
      );
    }

    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      return reportProcessor(toolbox, fail(interactiveBlockedMessage()));
    }

    const project = loadProject(process.cwd());
    if (!project.success || !project.data.data) {
      return reportProcessor(toolbox, project);
    }

    const plan = await collectGeneratePlan({
      config: project.data.data.config,
      projectRoot: project.data.data.root,
      ask: gluegunAsk(toolbox),
    });
    if (!plan.success || !plan.data.data) {
      return reportProcessor(toolbox, plan);
    }

    const generated = await executeGeneratePlan(plan.data.data, project.data.data.root);
    return reportProcessor(toolbox, generated);
  },
};
