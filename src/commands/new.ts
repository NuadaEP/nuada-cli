import { type GluegunToolbox } from 'gluegun';

import { generateNewProject } from '../generators';
import { readNewCommandFlags } from '../parsers';
import { collectNewProjectConfig, type PromptAsk } from '../prompts';
import { fail } from '../shared/domain';
import { reportProcessor } from '../runtime/command-result';

function gluegunAsk(toolbox: GluegunToolbox): PromptAsk {
  return async (question) => {
    if (question.choices && question.choices.length > 0) {
      const result = await toolbox.prompt.ask({
        type: 'select',
        name: question.name,
        message: question.message,
        choices: [...question.choices],
        initial: Math.max(question.choices.indexOf(question.defaultValue), 0),
      });
      return String(result[question.name] ?? question.defaultValue);
    }

    const result = await toolbox.prompt.ask({
      type: 'input',
      name: question.name,
      message: question.message,
      initial: question.defaultValue,
    });
    return String(result[question.name] ?? question.defaultValue);
  };
}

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
