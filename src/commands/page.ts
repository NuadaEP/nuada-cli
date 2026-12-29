import { type GluegunToolbox } from 'gluegun';

import { generateFrontendArtifact } from '../generators';
import { requireName } from '../naming';
import { readFrontendCliArgs } from '../parsers';
import { reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:page',
  description: 'Generate a web or mobile page',
  run: async (toolbox: GluegunToolbox) => {
    const parsed = readFrontendCliArgs(
      Array.isArray(toolbox.parameters.raw)
        ? (toolbox.parameters.raw as string[])
        : process.argv,
    );
    const name = requireName(parsed.name, 'page name');
    if (!name.success || !name.data.data) {
      return reportProcessor(toolbox, name);
    }

    const generated = await generateFrontendArtifact({
      artifact: 'page',
      name: name.data.data,
      options: parsed.options,
    });

    return reportProcessor(toolbox, generated);
  },
};
