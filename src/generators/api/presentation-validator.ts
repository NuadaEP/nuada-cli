import { type FieldSpec } from '../../parsers/fields';
import { fail, type Processor } from '../../shared/domain';
import { buildApiProps } from './props';
import { loadProject, requireApi } from './project';
import { fileAction, runApiGeneration } from './run';

export async function generatePresentationValidator(input: {
  context: string;
  name: string;
  fields: FieldSpec[];
  command?: string;
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const command = input.command ?? 'make:scaffold';
  const api = requireApi(project.data.data.config, command);
  if (!api.success) {
    return fail(api.data.message);
  }

  const { root, config } = project.data.data;
  const { names, props } = buildApiProps(
    config,
    input.context,
    input.name,
    input.fields,
  );

  return runApiGeneration({
    projectRoot: root,
    message: `Generated HTTP validators for ${names.pascal}.`,
    actions: [
      fileAction(
        'make/validator/presentation.validator.ts.ejs',
        `${names.sourceDir}/infra/presentation/validators/${names.kebab}.validator.ts`,
        props,
        {
          template: 'make/validator/presentation.validator.test.ts.ejs',
          target: `${names.testDir}/infra/presentation/validators/${names.kebab}.validator.test.ts`,
        },
      ),
    ],
  });
}
