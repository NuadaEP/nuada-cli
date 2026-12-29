import { type GluegunToolbox } from 'gluegun';

import { generateHttp } from '../generators/api';
import { loadProject } from '../generators/api/project';
import { reportProcessor } from '../runtime/command-result';
import { teach } from '../runtime/teach';

module.exports = {
  name: 'make:http',
  description: 'Generate the SDK HTTP client with fetch or axios',
  run: async (toolbox: GluegunToolbox) => {
    const wantsAxios = Boolean(toolbox.parameters.options.axios);
    const wantsFetch = Boolean(toolbox.parameters.options.fetch);
    if (wantsAxios && wantsFetch) {
      return reportProcessor(toolbox, {
        success: false,
        data: {
          message: teach(
            'Choose only one HTTP client flag: --fetch or --axios.',
            'pass a single HTTP client flag',
            'nuada make:http --fetch',
          ),
        },
      });
    }

    const project = loadProject(process.cwd());
    if (!project.success || !project.data.data) {
      return reportProcessor(toolbox, project);
    }

    const client = wantsAxios
      ? 'axios'
      : wantsFetch
        ? 'fetch'
        : (project.data.data.config.httpClient ?? 'fetch');

    const generated = await generateHttp({ client });
    return reportProcessor(toolbox, generated);
  },
};
