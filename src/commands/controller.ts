import { type GluegunToolbox } from 'gluegun';

import { generateController } from '../generators/api';
import { requireName } from '../naming';
import { reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:controller',
  description: 'Generate an Express controller in apps/api/src/context',
  run: async (toolbox: GluegunToolbox) => {
    const context = requireName(toolbox.parameters.first, 'context');
    if (!context.success) {
      return reportProcessor(toolbox, context);
    }

    const name = requireName(toolbox.parameters.second, 'controller name');
    if (!name.success || !context.data.data || !name.data.data) {
      return reportProcessor(toolbox, name);
    }

    const generated = await generateController({
      context: context.data.data,
      name: name.data.data,
      isPublic: Boolean(toolbox.parameters.options.public),
    });
    return reportProcessor(toolbox, generated);
  },
};
