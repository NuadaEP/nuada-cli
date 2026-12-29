import { type GluegunToolbox } from 'gluegun';

import { findProjectRoot, readNuadaConfig } from '../config';
import { requireName } from '../naming';
import { pendingGeneration, reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:controller',
  description: 'Generate an Express controller in apps/api/src/context',
  run: async (toolbox: GluegunToolbox) => {
    const context = requireName(toolbox.parameters.first, 'context');
    if (!context.success) {
      return reportProcessor(toolbox, context);
    }

    const name = requireName(toolbox.parameters.second, 'controller name');
    if (!name.success) {
      return reportProcessor(toolbox, name);
    }

    const root = findProjectRoot(process.cwd());
    if (!root.success || !root.data.data) {
      return reportProcessor(toolbox, root);
    }

    const config = readNuadaConfig(root.data.data);
    if (!config.success) {
      return reportProcessor(toolbox, config);
    }

    return reportProcessor(toolbox, pendingGeneration('nuada make:controller'));
  },
};
