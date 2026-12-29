import { type GluegunToolbox } from 'gluegun';

import { findProjectRoot, readNuadaConfig } from '../config';
import { pendingGeneration, reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:multer',
  description: 'Generate upload middleware configuration',
  run: async (toolbox: GluegunToolbox) => {
    const root = findProjectRoot(process.cwd());
    if (!root.success || !root.data.data) {
      return reportProcessor(toolbox, root);
    }

    const config = readNuadaConfig(root.data.data);
    if (!config.success) {
      return reportProcessor(toolbox, config);
    }

    if (!config.data.data?.apps.api) {
      return reportProcessor(toolbox, {
        success: false,
        data: { message: 'make:multer requires apps.api in nuada.config.json.' },
      });
    }

    return reportProcessor(toolbox, pendingGeneration('nuada make:multer'));
  },
};
