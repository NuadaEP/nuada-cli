import { type GluegunToolbox } from 'gluegun';

import { generateScaffold } from '../generators/api';
import { requireName } from '../naming';
import { parseFieldSpecs } from '../parsers';
import { reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:scaffold',
  description: 'Generate a full context module with model, API, and optional pages',
  run: async (toolbox: GluegunToolbox) => {
    const context = requireName(toolbox.parameters.first, 'context');
    if (!context.success) {
      return reportProcessor(toolbox, context);
    }

    const name = requireName(toolbox.parameters.second, 'scaffold name');
    if (!name.success || !context.data.data || !name.data.data) {
      return reportProcessor(toolbox, name);
    }

    const fields = parseFieldSpecs((toolbox.parameters.array ?? []).slice(2));
    if (!fields.success || !fields.data.data) {
      return reportProcessor(toolbox, fields);
    }

    const generated = await generateScaffold({
      context: context.data.data,
      name: name.data.data,
      fields: fields.data.data,
    });
    return reportProcessor(toolbox, generated);
  },
};
