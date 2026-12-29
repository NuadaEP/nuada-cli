import { type AuthMode } from '../../config';
import { toCamelCase, toKebabCase } from '../../naming';
import { fail, ok, type Processor } from '../../shared/domain';
import { buildTemplateProps } from '../template-props';
import { loadProject, requireApi } from './project';
import { fileAction, runApiGeneration } from './run';
import { ensureSessionRoutes, rebuildRootContainer } from './wire';

export async function generateAuthentication(input: {
  auth: AuthMode;
  oauthStrategies: string[];
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const api = requireApi(project.data.data.config, 'make:authentication');
  if (!api.success) {
    return fail(api.data.message);
  }

  const { root, config } = project.data.data;
  const nextConfig = {
    ...config,
    auth: input.auth,
    oauthStrategies: input.oauthStrategies,
  };
  const props = buildTemplateProps(nextConfig);
  const actions = [
    fileAction(
      'make/authentication/public.decorator.ts.ejs',
      'apps/api/src/shared/auth/public.decorator.ts',
      props,
      {
        template: 'make/authentication/public.decorator.test.ts.ejs',
        target: 'apps/api/test/shared/auth/public.decorator.test.ts',
      },
    ),
    fileAction(
      'make/authentication/current-user.decorator.ts.ejs',
      'apps/api/src/shared/auth/current-user.decorator.ts',
      props,
    ),
    fileAction(
      'make/authentication/auth.middleware.ts.ejs',
      'apps/api/src/shared/auth/auth.middleware.ts',
      props,
    ),
  ];

  if (props.hasAuth) {
    actions.push(
      fileAction(
        'make/authentication/jwt.adapter.ts.ejs',
        'apps/api/src/shared/auth/jwt.adapter.ts',
        props,
        {
          template: 'make/authentication/jwt.adapter.test.ts.ejs',
          target: 'apps/api/test/shared/auth/jwt.adapter.test.ts',
        },
      ),
      fileAction(
        'make/authentication/session.controller.ts.ejs',
        'apps/api/src/context/auth/infra/presentation/session.controller.ts',
        props,
        {
          template: 'make/authentication/session.controller.test.ts.ejs',
          target:
            'apps/api/test/context/auth/infra/presentation/session.controller.test.ts',
        },
      ),
      fileAction(
        'make/authentication/session.routes.ts.ejs',
        'apps/api/src/context/auth/infra/presentation/session.routes.ts',
        props,
      ),
      fileAction(
        'make/authentication/auth.container.ts.ejs',
        'apps/api/src/context/auth/auth.container.ts',
        props,
      ),
    );
  }

  for (const strategy of input.oauthStrategies) {
    const strategyKebab = toKebabCase(strategy);
    actions.push(
      fileAction(
        'make/authentication/oauth.adapter.ts.ejs',
        `apps/api/src/shared/auth/oauth/${strategyKebab}.adapter.ts`,
        {
          ...props,
          strategy,
          strategyKebab,
          strategyCamel: toCamelCase(strategy),
          strategyEnv: strategy.replace(/-/g, '_').toUpperCase(),
        },
        {
          template: 'make/authentication/oauth.adapter.test.ts.ejs',
          target: `apps/api/test/shared/auth/oauth/${strategyKebab}.adapter.test.ts`,
        },
      ),
    );
  }

  return runApiGeneration({
    projectRoot: root,
    message: 'Generated authentication.',
    updateConfig: () => nextConfig,
    actions,
    after: () => {
      if (props.hasAuth) {
        const session = ensureSessionRoutes(root);
        if (!session.success) {
          return session;
        }

        const rootContainer = rebuildRootContainer(root);
        if (!rootContainer.success) {
          return rootContainer;
        }
      }

      return ok('Authentication wiring completed.');
    },
  });
}
