import { type GluegunToolbox } from 'gluegun';

import { generateAuthentication } from '../generators/api';
import { reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'recipe:auth',
  description: 'Generate JWT authentication with make:authentication',
  run: async (toolbox: GluegunToolbox) => {
    const generated = await generateAuthentication({
      auth: 'jwt',
      oauthStrategies: [],
    });
    return reportProcessor(toolbox, generated);
  },
};
