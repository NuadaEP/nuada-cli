import { type FieldSpec } from '../../parsers/fields';
import { fail, type Processor } from '../../shared/domain';
import { buildApiProps } from './props';
import { loadProject } from './project';
import { fileAction, runApiGeneration } from './run';
import { ensureDomainType, ensureSdkExport } from './wire';
import { ok } from '../../shared/domain';

export async function generateValidator(input: {
  name: string;
  fields: FieldSpec[];
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const { root, config } = project.data.data;
  const { names, props } = buildApiProps(config, input.name, input.name, input.fields);

  return runApiGeneration({
    projectRoot: root,
    message: `Generated validator ${names.pascal}.`,
    actions: [
      fileAction(
        'make/validator/schema.ts.ejs',
        `packages/sdk/src/${names.kebab}.ts`,
        props,
        {
          template: 'make/validator/schema.test.ts.ejs',
          target: `packages/sdk/test/${names.kebab}.test.ts`,
        },
      ),
    ],
    after: () => {
      const types = ensureDomainType(root, names, props.fields);
      if (!types.success) {
        return types;
      }

      const exported = ensureSdkExport(root, names.kebab);
      if (!exported.success) {
        return exported;
      }

      return ok('Validator wiring completed.');
    },
  });
}
