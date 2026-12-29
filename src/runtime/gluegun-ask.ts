import { type GluegunToolbox } from 'gluegun';

import { type PromptAsk } from '../prompts';

export function gluegunAsk(toolbox: GluegunToolbox): PromptAsk {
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

export function wantsYes(options: Record<string, unknown>): boolean {
  return Boolean(options.yes ?? options.y);
}
