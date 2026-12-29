import { type GluegunToolbox } from 'gluegun';

import { findProjectRoot, readNuadaConfig } from '../config';
import { requireName } from '../naming';
import { parseFieldSpecs } from '../parsers';
import { pendingGeneration, reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:scaffold',
  description: 'Generate a full context module with model, API, and optional pages',
  run: async (toolbox: GluegunToolbox) => {
    const context = requireName(toolbox.parameters.first, 'context');
    if (!context.success) {
      return reportProcessor(toolbox, context);
    }

    const name = requireName(toolbox.parameters.second, 'scaffold name');
    if (!name.success) {
      return reportProcessor(toolbox, name);
    }

    const fields = parseFieldSpecs((toolbox.parameters.array ?? []).slice(2));
    if (!fields.success) {
      return reportProcessor(toolbox, fields);
    }

    const root = findProjectRoot(process.cwd());
    if (!root.success || !root.data.data) {
      return reportProcessor(toolbox, root);
    }

    const config = readNuadaConfig(root.data.data);
    if (!config.success) {
      return reportProcessor(toolbox, config);
    }

    return reportProcessor(toolbox, pendingGeneration('nuada make:scaffold'));
  },
};
