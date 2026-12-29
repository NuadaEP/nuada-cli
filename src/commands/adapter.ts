import { type GluegunToolbox } from 'gluegun';

import {
  generateAdapter,
  listAdapterTargets,
  ADAPTER_SHARED_TARGET,
} from '../generators/api/adapter';
import { loadProject, requireApi } from '../generators/api/project';
import { requireName, toKebabCase } from '../naming';
import { gluegunAsk, wantsYes } from '../runtime/gluegun-ask';
import { reportProcessor } from '../runtime/command-result';

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

module.exports = {
  name: 'make:adapter',
  description: 'Generate an outbound adapter in a bounded context or shared',
  run: async (toolbox: GluegunToolbox) => {
    const name = requireName(toolbox.parameters.first, 'adapter name');
    if (!name.success || !name.data.data) {
      return reportProcessor(toolbox, name);
    }

    const project = loadProject(process.cwd());
    if (!project.success || !project.data.data) {
      return reportProcessor(toolbox, project);
    }

    const api = requireApi(project.data.data.config, 'make:adapter');
    if (!api.success) {
      return reportProcessor(toolbox, api);
    }

    const options = toolbox.parameters.options as Record<string, unknown>;
    const yes = wantsYes(options);
    const ask = yes ? undefined : gluegunAsk(toolbox);
    const targets = listAdapterTargets(project.data.data.root);

    let target = asString(options.context);
    if (target) {
      target = toKebabCase(target);
    }

    if (!target && ask) {
      const answer = await ask({
        name: 'context',
        message: 'Where should the adapter live?',
        choices: targets,
        defaultValue: targets.includes('sample')
          ? 'sample'
          : (targets[0] ?? ADAPTER_SHARED_TARGET),
      });
      target = toKebabCase(answer);
    }

    if (!target) {
      if (yes) {
        return reportProcessor(toolbox, {
          success: false,
          data: {
            message:
              'Missing --context. Pass --context <bounded-context>|shared with --yes.',
          },
        });
      }
      return reportProcessor(toolbox, {
        success: false,
        data: { message: 'No bounded context selected.' },
      });
    }

    if (!targets.includes(target)) {
      return reportProcessor(toolbox, {
        success: false,
        data: {
          message: `Unknown target "${target}". Choose one of: ${targets.join(', ')}.`,
        },
      });
    }

    const generated = await generateAdapter({
      name: name.data.data,
      target,
    });
    return reportProcessor(toolbox, generated);
  },
};
