import { fail, ok, type Processor } from '../shared/domain';

export interface PromptQuestion<T extends string = string> {
  name: string;
  message: string;
  choices?: readonly T[];
  defaultValue: T;
}

export type PromptAsk = (question: {
  name: string;
  message: string;
  choices?: readonly string[];
  defaultValue: string;
}) => Promise<string>;

export async function resolveAnswer<T extends string>(
  question: PromptQuestion<T>,
  options: {
    yes: boolean;
    flagValue?: string;
    ask?: PromptAsk;
  },
): Promise<Processor<T>> {
  if (options.flagValue) {
    if (question.choices && !question.choices.includes(options.flagValue as T)) {
      return fail(
        `Invalid value "${options.flagValue}" for ${question.name}. Valid: ${question.choices.join(', ')}.`,
      );
    }

    return ok(`${question.name} resolved from flags.`, options.flagValue as T);
  }

  if (options.yes || !options.ask) {
    return ok(`${question.name} resolved from defaults.`, question.defaultValue);
  }

  const answer = await options.ask({
    name: question.name,
    message: question.message,
    choices: question.choices,
    defaultValue: question.defaultValue,
  });

  const value = (answer || question.defaultValue) as T;

  if (question.choices && !question.choices.includes(value)) {
    return fail(
      `Invalid value "${value}" for ${question.name}. Valid: ${question.choices.join(', ')}.`,
    );
  }

  return ok(`${question.name} resolved from prompt.`, value);
}
