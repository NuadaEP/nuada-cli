import { type GluegunToolbox } from 'gluegun';

import { generateValidator } from '../generators/api';
import { requireName } from '../naming';
import { parseFieldSpecs } from '../parsers';
import { reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'make:validator',
  description: 'Generate Zod schemas and types in packages/sdk',
  run: async (toolbox: GluegunToolbox) => {
    const name = requireName(toolbox.parameters.first, 'validator name');
    if (!name.success || !name.data.data) {
      return reportProcessor(toolbox, name);
    }

    const fields = parseFieldSpecs((toolbox.parameters.array ?? []).slice(1));
    if (!fields.success || !fields.data.data) {
      return reportProcessor(toolbox, fields);
    }

    const generated = await generateValidator({
      name: name.data.data,
      fields: fields.data.data,
    });
    return reportProcessor(toolbox, generated);
  },
};
