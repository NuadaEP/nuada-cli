import { type GluegunToolbox } from 'gluegun';

import { generateNewProject } from '../generators';
import { readNewCommandFlags } from '../parsers';
import { collectNewProjectConfig } from '../prompts';
import { fail } from '../shared/domain';
import { reportProcessor } from '../runtime/command-result';
import { gluegunAsk } from '../runtime/gluegun-ask';

module.exports = {
  name: 'new',
  description: 'Create a Nuada monorepo',
  run: async (toolbox: GluegunToolbox) => {
    const flags = readNewCommandFlags(
      toolbox.parameters.options as Record<string, unknown>,
    );
    const ask = flags.yes ? undefined : gluegunAsk(toolbox);
    const resolved = await collectNewProjectConfig({
      projectName: toolbox.parameters.first,
      flags,
      ask,
      askText: ask
        ? async (question) =>
            ask({
              name: question.name,
              message: question.message,
              defaultValue: question.defaultValue,
            })
        : undefined,
    });

    if (!resolved.success || !resolved.data.data) {
      return reportProcessor(
        toolbox,
        resolved.success ? fail('Could not resolve project config.') : resolved,
      );
    }

    const generated = await generateNewProject(resolved.data.data);
    return reportProcessor(toolbox, generated);
  },
};
