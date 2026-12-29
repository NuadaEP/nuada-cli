import { type FieldSpec } from '../../parsers/fields';
import { fail, ok, type Processor } from '../../shared/domain';
import { generateController } from './controller';
import { generateModel } from './model';
import { generatePresentationValidator } from './presentation-validator';
import { generateValidator } from './validator';
import { buildApiProps } from './props';
import { loadProject, requireApi } from './project';
import { fileAction, runApiGeneration } from './run';

export async function generateScaffold(input: {
  context: string;
  name: string;
  fields: FieldSpec[];
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const api = requireApi(project.data.data.config, 'make:scaffold');
  if (!api.success) {
    return fail(api.data.message);
  }

  const model = await generateModel(input);
  if (!model.success) {
    return model;
  }

  const controller = await generateController({
    context: input.context,
    name: input.name,
    fields: input.fields,
    cwd: input.cwd,
  });
  if (!controller.success) {
    return controller;
  }

  const validator = await generateValidator({
    name: input.name,
    fields: input.fields,
    cwd: input.cwd,
  });
  if (!validator.success) {
    return validator;
  }

  const presentationValidator = await generatePresentationValidator({
    context: input.context,
    name: input.name,
    fields: input.fields,
    cwd: input.cwd,
  });
  if (!presentationValidator.success) {
    return presentationValidator;
  }

  const { root, config } = project.data.data;
  const { names, props } = buildApiProps(
    config,
    input.context,
    input.name,
    input.fields,
  );
  const files = [
    ...(model.data.data?.files ?? []),
    ...(controller.data.data?.files ?? []),
    ...(validator.data.data?.files ?? []),
    ...(presentationValidator.data.data?.files ?? []),
  ];

  if (config.apps.web) {
    const webRoot =
      config.webFramework === 'react' ? 'apps/web/src/pages' : 'apps/web/src/app';
    const pages = [
      {
        kind: 'list',
        template: 'make/scaffold/web-list.tsx.ejs',
        target: `${webRoot}/${names.pluralKebab}/page.tsx`,
      },
      {
        kind: 'detail',
        template: 'make/scaffold/web-detail.tsx.ejs',
        target: `${webRoot}/${names.pluralKebab}/[id]/page.tsx`,
      },
      {
        kind: 'form',
        template: 'make/scaffold/web-form.tsx.ejs',
        target: `${webRoot}/${names.pluralKebab}/new/page.tsx`,
      },
    ];

    if (config.webFramework === 'react') {
      pages[0].target = `${webRoot}/${names.kebab}-list.tsx`;
      pages[1].target = `${webRoot}/${names.kebab}-detail.tsx`;
      pages[2].target = `${webRoot}/${names.kebab}-form.tsx`;
    }

    const web = await runApiGeneration({
      projectRoot: root,
      message: 'Generated scaffold pages.',
      actions: pages.map((page) =>
        fileAction(
          page.template,
          page.target,
          { ...props, pageKind: page.kind },
          {
            template: 'make/scaffold/web-page.test.ts.ejs',
            target: `apps/web/test/${names.kebab}-${page.kind}.test.ts`,
          },
        ),
      ),
    });
    if (!web.success) {
      return web;
    }
    files.push(...(web.data.data?.files ?? []));
  }

  if (config.apps.mobile) {
    const screens = [
      { kind: 'list', pagePascal: 'List' },
      { kind: 'detail', pagePascal: 'Detail' },
      { kind: 'form', pagePascal: 'Form' },
    ];
    const mobile = await runApiGeneration({
      projectRoot: root,
      message: 'Generated scaffold screens.',
      actions: screens.map((screen) =>
        fileAction(
          'make/scaffold/mobile-screen.tsx.ejs',
          `apps/mobile/src/screens/${names.kebab}-${screen.kind}.tsx`,
          { ...props, pageKind: screen.kind, pagePascal: screen.pagePascal },
          {
            template: 'make/scaffold/web-page.test.ts.ejs',
            target: `apps/mobile/test/screens/${names.kebab}-${screen.kind}.test.ts`,
          },
        ),
      ),
    });
    if (!mobile.success) {
      return mobile;
    }
    files.push(...(mobile.data.data?.files ?? []));
  }

  return ok(`Generated scaffold ${names.pascal}.`, { files });
}
