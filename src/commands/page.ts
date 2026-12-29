import { type GluegunToolbox } from 'gluegun';

import { findProjectRoot, readNuadaConfig } from '../config';
import { requireName } from '../naming';
import { pendingGeneration, reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:page',
  description: 'Generate a web or mobile page',
  run: async (toolbox: GluegunToolbox) => {
    const name = requireName(toolbox.parameters.first, 'page name');
    if (!name.success) {
      return reportProcessor(toolbox, name);
    }

    const options = toolbox.parameters.options as Record<string, unknown>;
    if (options.web && options.mobile) {
      return reportProcessor(toolbox, {
        success: false,
        data: { message: 'Choose only one of --web or --mobile.' },
      });
    }

    const root = findProjectRoot(process.cwd());
    if (!root.success || !root.data.data) {
      return reportProcessor(toolbox, root);
    }

    const config = readNuadaConfig(root.data.data);
    if (!config.success || !config.data.data) {
      return reportProcessor(toolbox, config);
    }

    const target = options.mobile ? 'mobile' : 'web';
    if (target === 'web' && !config.data.data.apps.web) {
      return reportProcessor(toolbox, {
        success: false,
        data: { message: 'make:page --web requires apps.web.' },
      });
    }
    if (target === 'mobile' && !config.data.data.apps.mobile) {
      return reportProcessor(toolbox, {
        success: false,
        data: { message: 'make:page --mobile requires apps.mobile.' },
      });
    }

    return reportProcessor(toolbox, pendingGeneration('nuada make:page'));
  },
};
