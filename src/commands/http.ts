import { type GluegunToolbox } from 'gluegun';

import { findProjectRoot, readNuadaConfig } from '../config';
import { pendingGeneration, reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:http',
  description: 'Generate the SDK HTTP client with fetch or axios',
  run: async (toolbox: GluegunToolbox) => {
    const root = findProjectRoot(process.cwd());
    if (!root.success || !root.data.data) {
      return reportProcessor(toolbox, root);
    }

    const config = readNuadaConfig(root.data.data);
    if (!config.success) {
      return reportProcessor(toolbox, config);
    }

    const wantsAxios = Boolean(toolbox.parameters.options.axios);
    const wantsFetch = Boolean(toolbox.parameters.options.fetch);
    if (wantsAxios && wantsFetch) {
      return reportProcessor(toolbox, {
        success: false,
        data: { message: 'Choose only one HTTP client flag: --fetch or --axios.' },
      });
    }

    return reportProcessor(toolbox, pendingGeneration('nuada make:http'));
  },
};
