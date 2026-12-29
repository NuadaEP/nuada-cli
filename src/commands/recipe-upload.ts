import { type GluegunToolbox } from 'gluegun';

import { generateMulter } from '../generators/api';
import { reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'recipe:upload',
  description: 'Generate upload middleware with make:multer defaults',
  run: async (toolbox: GluegunToolbox) => {
    const generated = await generateMulter({
      options: {
        cardinality: 'single',
        mime: ['all'],
      },
    });
    return reportProcessor(toolbox, generated);
  },
};
