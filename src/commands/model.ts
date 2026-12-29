import { type GluegunToolbox } from 'gluegun';

import { generateModel } from '../generators/api';
import { requireName } from '../naming';
import { parseFieldSpecs } from '../parsers';
import { reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:model',
  description: 'Generate a Prisma model, domain entity, mapper, and repository',
  run: async (toolbox: GluegunToolbox) => {
    const context = requireName(toolbox.parameters.first, 'context');
    if (!context.success) {
      return reportProcessor(toolbox, context);
    }

    const name = requireName(toolbox.parameters.second, 'model name');
    if (!name.success || !context.data.data || !name.data.data) {
      return reportProcessor(toolbox, name);
    }

    const fields = parseFieldSpecs((toolbox.parameters.array ?? []).slice(2));
    if (!fields.success || !fields.data.data) {
      return reportProcessor(toolbox, fields);
    }

    const generated = await generateModel({
      context: context.data.data,
      name: name.data.data,
      fields: fields.data.data,
      isAggregate: Boolean(toolbox.parameters.options.aggregate),
    });
    return reportProcessor(toolbox, generated);
  },
};
