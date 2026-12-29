import { type GluegunToolbox } from 'gluegun';

import { readNewCommandFlags, resolveNewConfig } from '../parsers';
import { fail } from '../shared/domain';
import { pendingGeneration, reportProcessor } from '../runtime/command-result';

module.exports = {
  name: 'new',
  description: 'Create a Nuada monorepo',
  run: async (toolbox: GluegunToolbox) => {
    const flags = readNewCommandFlags(
      toolbox.parameters.options as Record<string, unknown>,
    );
    const resolved = resolveNewConfig(toolbox.parameters.first, flags);

    if (!resolved.success) {
      return reportProcessor(toolbox, resolved);
    }

    if (!flags.yes) {
      toolbox.print.warning(
        'Interactive setup will run in the new-command change. Pass --yes and flags for a deterministic config.',
      );
    }

    return reportProcessor(
      toolbox,
      resolved.data.data
        ? pendingGeneration('nuada new')
        : fail('Could not resolve project config.'),
    );
  },
};
