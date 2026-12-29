import { type NuadaConfig } from '../../config';
import { runGenerationPipeline } from '../../pipeline';
import { templatesDir } from '../../runtime/paths';
import { type Actions, fail, ok, type Processor } from '../../shared/domain';

export async function runApiGeneration(options: {
  projectRoot: string;
  actions: Actions;
  updateConfig?: (config: NuadaConfig) => NuadaConfig;
  after?: () => Processor<unknown>;
  message: string;
}): Promise<Processor<{ files: string[] }>> {
  const result = await runGenerationPipeline({
    projectRoot: options.projectRoot,
    templatesDir: templatesDir(),
    actions: options.actions,
    requireConfig: true,
    updateConfig: options.updateConfig,
    lint: false,
  });

  if (!result.success || !result.data.data) {
    return fail(result.data.message);
  }

  if (options.after) {
    const patched = options.after();
    if (!patched.success) {
      return fail(patched.data.message);
    }
  }

  return ok(options.message, { files: result.data.data.files });
}

export function fileAction(
  template: string,
  target: string,
  props: Record<string, unknown>,
  test?: { template: string; target: string },
): Actions[number] {
  return test
    ? { template, target, props, test: { ...test, props } }
    : { template, target, props };
}
