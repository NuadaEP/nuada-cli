import { type GluegunToolbox } from 'gluegun';

import { generateFrontendArtifact } from '../generators';
import { requireName } from '../naming';
import { parseContextFieldSpecs, readFrontendCliArgs } from '../parsers';
import { reportProcessor } from '../runtime/command-result';
import { fail } from '../shared/domain';

module.exports = {
  name: 'make:context',
  description: 'Generate a React Context API module for web or mobile',
  run: async (toolbox: GluegunToolbox) => {
    const parsed = readFrontendCliArgs(
      Array.isArray(toolbox.parameters.raw)
        ? (toolbox.parameters.raw as string[])
        : process.argv,
    );
    const name = requireName(parsed.name, 'context name');
    if (!name.success || !name.data.data) {
      return reportProcessor(toolbox, name);
    }

    const fields = parseContextFieldSpecs(parsed.fields);
    if (!fields.success || !fields.data.data) {
      return reportProcessor(toolbox, fields);
    }

    if (parsed.options.type !== undefined && typeof parsed.options.type !== 'string') {
      return reportProcessor(
        toolbox,
        fail('Flag --type requires an existing type name.'),
      );
    }

    const generated = await generateFrontendArtifact({
      artifact: 'context',
      name: name.data.data,
      options: parsed.options,
      fields: fields.data.data,
      typeName:
        typeof parsed.options.type === 'string' ? parsed.options.type : undefined,
    });

    return reportProcessor(toolbox, generated);
  },
};
