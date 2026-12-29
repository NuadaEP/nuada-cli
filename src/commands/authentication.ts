import { type GluegunToolbox } from 'gluegun';

import { AUTH_MODES, type AuthMode } from '../config';
import { generateAuthentication } from '../generators/api';
import { reportProcessor } from '../runtime/command-result';
import { wantsYes } from '../runtime/gluegun-ask';
import { loadProject } from '../generators/api/project';

function collectOauth(options: Record<string, unknown>): string[] {
  const values: string[] = [];
  const raw = options.oauth;

  if (typeof raw === 'string') {
    values.push(raw);
  } else if (Array.isArray(raw)) {
    values.push(...raw.filter((item): item is string => typeof item === 'string'));
  }

  for (const [key, value] of Object.entries(options)) {
    if (key.startsWith('oauth:') && value) {
      values.push(key.slice('oauth:'.length));
    }
  }

  return [...new Set(values.filter(Boolean))];
}

module.exports = {
  name: 'make:authentication',
  alias: ['make:auth'],
  description: 'Generate authentication adapters, middleware, and @Public()',
  run: async (toolbox: GluegunToolbox) => {
    const project = loadProject(process.cwd());
    if (!project.success || !project.data.data) {
      return reportProcessor(toolbox, project);
    }

    const options = toolbox.parameters.options as Record<string, unknown>;
    const oauth = collectOauth(options);
    let auth: AuthMode = oauth.length > 0 ? 'oauth' : 'jwt';

    if (
      typeof options.auth === 'string' &&
      (AUTH_MODES as readonly string[]).includes(options.auth)
    ) {
      auth = options.auth as AuthMode;
    } else if (options.none) {
      auth = 'none';
    } else if (
      !options.jwt &&
      oauth.length === 0 &&
      !wantsYes(options) &&
      project.data.data.config.auth
    ) {
      auth = project.data.data.config.auth;
    }

    const generated = await generateAuthentication({
      auth,
      oauthStrategies:
        auth === 'oauth'
          ? oauth.length > 0
            ? oauth
            : (project.data.data.config.oauthStrategies ?? [])
          : [],
    });
    return reportProcessor(toolbox, generated);
  },
};
