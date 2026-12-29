import { type GluegunToolbox } from 'gluegun';

import { findProjectRoot, readNuadaConfig } from '../config';
import { requireName } from '../naming';
import { parseFieldSpecs } from '../parsers';
import { pendingGeneration, reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:context',
  description: 'Generate a React Context API module for web or mobile',
  run: async (toolbox: GluegunToolbox) => {
    const name = requireName(toolbox.parameters.first, 'context name');
    if (!name.success) {
      return reportProcessor(toolbox, name);
    }

    const rawFields = (toolbox.parameters.array ?? []).slice(1);
    if (rawFields.length > 0) {
      const fields = parseFieldSpecs(rawFields);
      if (!fields.success) {
        return reportProcessor(toolbox, fields);
      }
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
    if (!config.success) {
      return reportProcessor(toolbox, config);
    }

    return reportProcessor(toolbox, pendingGeneration('nuada make:context'));
  },
};
