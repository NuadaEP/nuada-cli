import { type NuadaConfig } from '../config';
import { type Action } from '../shared/domain';
import { buildTemplateProps, type TemplateProps } from './template-props';

function file(template: string, target: string, props: TemplateProps): Action {
  return { template, target, props };
}

function withTest(
  template: string,
  target: string,
  testTemplate: string,
  testTarget: string,
  props: TemplateProps,
): Action {
  return {
    template,
    target,
    props,
    test: {
      template: testTemplate,
      target: testTarget,
      props,
    },
  };
}

function rootActions(props: TemplateProps): Action[] {
  const actions: Action[] = [
    file('new/root/package.json.ejs', 'package.json', props),
    file('new/root/pnpm-workspace.yaml.ejs', 'pnpm-workspace.yaml', props),
    file('new/root/turbo.json.ejs', 'turbo.json', props),
    file('new/root/tsconfig.base.json.ejs', 'tsconfig.base.json', props),
    file('new/root/gitignore.ejs', '.gitignore', props),
    file('new/root/npmrc.ejs', '.npmrc', props),
    file('new/root/env.example.ejs', '.env.example', props),
    file('new/root/readme.md.ejs', 'README.md', props),
    file('new/root/jest.config.cjs.ejs', 'jest.config.cjs', props),
  ];

  if (props.isServerDatabase) {
    actions.push(file('new/root/docker-compose.yml.ejs', 'docker-compose.yml', props));
  }

  return actions;
}

function packageActions(props: TemplateProps): Action[] {
  const actions: Action[] = [
    file(
      'new/packages/domain-types/package.json.ejs',
      'packages/domain-types/package.json',
      props,
    ),
    file(
      'new/packages/domain-types/tsconfig.json.ejs',
      'packages/domain-types/tsconfig.json',
      props,
    ),
    file(
      'new/packages/jest.config.cjs.ejs',
      'packages/domain-types/jest.config.cjs',
      props,
    ),
    withTest(
      'new/packages/domain-types/index.ts.ejs',
      'packages/domain-types/src/index.ts',
      'new/packages/domain-types/index.test.ts.ejs',
      'packages/domain-types/test/index.test.ts',
      props,
    ),
    file('new/packages/sdk/package.json.ejs', 'packages/sdk/package.json', props),
    file('new/packages/sdk/tsconfig.json.ejs', 'packages/sdk/tsconfig.json', props),
    file('new/packages/jest.config.cjs.ejs', 'packages/sdk/jest.config.cjs', props),
    withTest(
      'new/packages/sdk/index.ts.ejs',
      'packages/sdk/src/index.ts',
      'new/packages/sdk/index.test.ts.ejs',
      'packages/sdk/test/index.test.ts',
      props,
    ),
    file('new/packages/sdk/sample.ts.ejs', 'packages/sdk/src/sample.ts', props),
    file('new/packages/sdk/http.ts.ejs', 'packages/sdk/src/http.ts', props),
    file('new/packages/sdk/client.ts.ejs', 'packages/sdk/src/client.ts', props),
  ];

  if (props.hasDatabase) {
    actions.push(
      file(
        'new/packages/database/package.json.ejs',
        'packages/database/package.json',
        props,
      ),
      file(
        'new/packages/database/tsconfig.json.ejs',
        'packages/database/tsconfig.json',
        props,
      ),
      file(
        'new/packages/database/tsconfig.build.json.ejs',
        'packages/database/tsconfig.build.json',
        props,
      ),
      file(
        'new/packages/database/jest.config.cjs.ejs',
        'packages/database/jest.config.cjs',
        props,
      ),
      file(
        'new/packages/database/schema.prisma.ejs',
        'packages/database/prisma/schema.prisma',
        props,
      ),
      file(
        'new/packages/database/client.ts.ejs',
        'packages/database/src/client.ts',
        props,
      ),
      withTest(
        'new/packages/database/index.ts.ejs',
        'packages/database/src/index.ts',
        'new/packages/database/index.test.ts.ejs',
        'packages/database/test/index.test.ts',
        props,
      ),
    );

    if (!props.usesPrisma6) {
      actions.push(
        file(
          'new/packages/database/prisma.config.ts.ejs',
          'packages/database/prisma.config.ts',
          props,
        ),
      );
    }
  }

  if (props.hasUi) {
    actions.push(
      file('new/packages/ui/package.json.ejs', 'packages/ui/package.json', props),
      file('new/packages/ui/tsconfig.json.ejs', 'packages/ui/tsconfig.json', props),
      file('new/packages/jest.config.cjs.ejs', 'packages/ui/jest.config.cjs', props),
      file(
        'new/packages/ui/tailwind-preset.cjs.ejs',
        'packages/ui/tailwind-preset.cjs',
        props,
      ),
      file('new/packages/ui/styles.ts.ejs', 'packages/ui/src/styles.ts', props),
      file(
        'new/packages/ui/nuada-layout.tsx.ejs',
        'packages/ui/src/nuada-layout.tsx',
        props,
      ),
      withTest(
        'new/packages/ui/index.ts.ejs',
        'packages/ui/src/index.ts',
        'new/packages/ui/index.test.ts.ejs',
        'packages/ui/test/index.test.ts',
        props,
      ),
    );
  }

  return actions;
}

function apiActions(props: TemplateProps): Action[] {
  if (!props.apps.api) {
    return [];
  }

  const actions: Action[] = [
    file('new/api/package.json.ejs', 'apps/api/package.json', props),
    file('new/api/tsconfig.json.ejs', 'apps/api/tsconfig.json', props),
    file('new/api/jest.config.cjs.ejs', 'apps/api/jest.config.cjs', props),
    file('new/api/env.example.ejs', 'apps/api/.env.example', props),
    file('new/api/main.ts.ejs', 'apps/api/src/main.ts', props),
    file('new/api/app.ts.ejs', 'apps/api/src/app.ts', props),
    file('new/api/shared/env.ts.ejs', 'apps/api/src/shared/env.ts', props),
    file(
      'new/api/shared/http/rate-limit.ts.ejs',
      'apps/api/src/shared/http/rate-limit.ts',
      props,
    ),
    file('new/api/shared/errors.ts.ejs', 'apps/api/src/shared/errors.ts', props),
    file(
      'new/api/shared/http/validate.ts.ejs',
      'apps/api/src/shared/http/validate.ts',
      props,
    ),
    file(
      'new/api/shared/domain/base.repository.ts.ejs',
      'apps/api/src/shared/domain/base.repository.ts',
      props,
    ),
    file(
      'new/api/shared/di/container.ts.ejs',
      'apps/api/src/shared/di/container.ts',
      props,
    ),
    file(
      'new/api/shared/auth/public.decorator.ts.ejs',
      'apps/api/src/shared/auth/public.decorator.ts',
      props,
    ),
    file(
      'new/api/shared/auth/current-user.decorator.ts.ejs',
      'apps/api/src/shared/auth/current-user.decorator.ts',
      props,
    ),
    file(
      'new/api/shared/auth/auth.middleware.ts.ejs',
      'apps/api/src/shared/auth/auth.middleware.ts',
      props,
    ),
    withTest(
      'new/api/sample/sample.entity.ts.ejs',
      'apps/api/src/context/sample/domain/modules/entities/sample.entity.ts',
      'new/api/sample/sample.entity.test.ts.ejs',
      'apps/api/test/context/sample/domain/modules/entities/sample.entity.test.ts',
      props,
    ),
    withTest(
      'new/api/sample/sample.aggregate.ts.ejs',
      'apps/api/src/context/sample/domain/modules/aggregates/sample-catalog.aggregate.ts',
      'new/api/sample/sample.aggregate.test.ts.ejs',
      'apps/api/test/context/sample/domain/modules/aggregates/sample-catalog.aggregate.test.ts',
      props,
    ),
    file(
      'new/api/sample/sample.repository.ts.ejs',
      'apps/api/src/context/sample/domain/repositories/sample.repository.ts',
      props,
    ),
    withTest(
      'new/api/sample/list-samples.usecase.ts.ejs',
      'apps/api/src/context/sample/application/usecases/list-samples.usecase.ts',
      'new/api/sample/list-samples.usecase.test.ts.ejs',
      'apps/api/test/context/sample/application/usecases/list-samples.usecase.test.ts',
      props,
    ),
    withTest(
      'new/api/sample/create-sample.usecase.ts.ejs',
      'apps/api/src/context/sample/application/usecases/create-sample.usecase.ts',
      'new/api/sample/create-sample.usecase.test.ts.ejs',
      'apps/api/test/context/sample/application/usecases/create-sample.usecase.test.ts',
      props,
    ),
    file(
      'new/api/sample/prisma-sample.repository.ts.ejs',
      'apps/api/src/context/sample/infra/repositories/prisma-sample.repository.ts',
      props,
    ),
    withTest(
      'new/api/sample/sample.validator.ts.ejs',
      'apps/api/src/context/sample/infra/presentation/validators/sample.validator.ts',
      'new/api/sample/sample.validator.test.ts.ejs',
      'apps/api/test/context/sample/infra/presentation/validators/sample.validator.test.ts',
      props,
    ),
    file(
      'new/api/sample/sample.container.ts.ejs',
      'apps/api/src/context/sample/sample.container.ts',
      props,
    ),
    file(
      'new/api/sample/in-memory-sample.repository.ts.ejs',
      'apps/api/test/context/sample/in-memory-sample.repository.ts',
      props,
    ),
  ];

  if (props.isRest) {
    actions.push(
      withTest(
        'new/api/sample/sample.controller.ts.ejs',
        'apps/api/src/context/sample/infra/presentation/sample.controller.ts',
        'new/api/sample/sample.controller.test.ts.ejs',
        'apps/api/test/context/sample/infra/presentation/sample.controller.test.ts',
        props,
      ),
      file(
        'new/api/sample/sample.routes.ts.ejs',
        'apps/api/src/context/sample/infra/presentation/sample.routes.ts',
        props,
      ),
    );
  }

  if (props.isGraphql) {
    actions.push(
      file(
        'new/api/graphql/schema.ts.ejs',
        'apps/api/src/shared/http/graphql-schema.ts',
        props,
      ),
      withTest(
        'new/api/sample/sample.resolver.ts.ejs',
        'apps/api/src/context/sample/infra/presentation/sample.resolver.ts',
        'new/api/sample/sample.resolver.test.ts.ejs',
        'apps/api/test/context/sample/infra/presentation/sample.resolver.test.ts',
        props,
      ),
    );
  }

  return actions;
}

function webActions(props: TemplateProps): Action[] {
  if (!props.apps.web) {
    return [];
  }

  const shared: Action[] = [
    file('new/web/package.json.ejs', 'apps/web/package.json', props),
    file('new/web/tsconfig.json.ejs', 'apps/web/tsconfig.json', props),
    file('new/packages/jest.config.cjs.ejs', 'apps/web/jest.config.cjs', props),
    file('new/web/env.example.ejs', 'apps/web/.env.example', props),
    file('new/web/globals.css.ejs', 'apps/web/src/globals.css', props),
    file('new/web/tailwind.config.ts.ejs', 'apps/web/tailwind.config.ts', props),
    file('new/web/postcss.config.mjs.ejs', 'apps/web/postcss.config.mjs', props),
    withTest(
      'new/web/samples.ts.ejs',
      'apps/web/src/lib/samples.ts',
      'new/web/samples.test.ts.ejs',
      'apps/web/test/lib/samples.test.ts',
      props,
    ),
  ];

  if (props.isNext) {
    shared.push(
      file('new/web/next/next.config.mjs.ejs', 'apps/web/next.config.mjs', props),
      file('new/web/next/next-env.d.ts.ejs', 'apps/web/next-env.d.ts', props),
      file('new/web/next/layout.tsx.ejs', 'apps/web/src/app/layout.tsx', props),
      file('new/web/next/page.tsx.ejs', 'apps/web/src/app/page.tsx', props),
    );
  } else {
    shared.push(
      file('new/web/react/index.html.ejs', 'apps/web/index.html', props),
      file('new/web/react/vite.config.ts.ejs', 'apps/web/vite.config.ts', props),
      file('new/web/react/main.tsx.ejs', 'apps/web/src/main.tsx', props),
      file('new/web/react/app.tsx.ejs', 'apps/web/src/App.tsx', props),
      file('new/web/react/vite-env.d.ts.ejs', 'apps/web/src/vite-env.d.ts', props),
    );
  }

  return shared;
}

function mobileActions(props: TemplateProps): Action[] {
  if (!props.apps.mobile) {
    return [];
  }

  return [
    file('new/mobile/package.json.ejs', 'apps/mobile/package.json', props),
    file('new/mobile/tsconfig.json.ejs', 'apps/mobile/tsconfig.json', props),
    file('new/packages/jest.config.cjs.ejs', 'apps/mobile/jest.config.cjs', props),
    file('new/mobile/app.json.ejs', 'apps/mobile/app.json', props),
    file('new/mobile/babel.config.js.ejs', 'apps/mobile/babel.config.js', props),
    file('new/mobile/metro.config.js.ejs', 'apps/mobile/metro.config.js', props),
    file('new/mobile/tailwind.config.js.ejs', 'apps/mobile/tailwind.config.js', props),
    file('new/mobile/global.css.ejs', 'apps/mobile/global.css', props),
    file(
      'new/mobile/nativewind-env.d.ts.ejs',
      'apps/mobile/nativewind-env.d.ts',
      props,
    ),
    file('new/mobile/app.tsx.ejs', 'apps/mobile/App.tsx', props),
    withTest(
      'new/mobile/sample-context.tsx.ejs',
      'apps/mobile/src/contexts/sample-context.tsx',
      'new/mobile/sample-context.test.ts.ejs',
      'apps/mobile/test/contexts/sample-context.test.ts',
      props,
    ),
  ];
}

export function buildNewProjectActions(config: NuadaConfig): Action[] {
  const props = buildTemplateProps(config);
  return [
    ...rootActions(props),
    ...packageActions(props),
    ...apiActions(props),
    ...webActions(props),
    ...mobileActions(props),
  ];
}
