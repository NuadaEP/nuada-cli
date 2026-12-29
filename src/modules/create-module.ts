import { type CreateModule } from '../shared/domain';
import { runGenerationPipeline } from '../pipeline';

export class PipelineCreateModule implements CreateModule.Execute {
  constructor(
    private readonly projectRoot: string,
    private readonly templatesDir: string,
  ) {}

  public async execute<T = unknown>({
    actions,
    name,
  }: CreateModule.Request): Promise<CreateModule.Response<T>> {
    const result = await runGenerationPipeline({
      projectRoot: this.projectRoot,
      templatesDir: this.templatesDir,
      actions,
      requireConfig: true,
      lint: false,
    });

    if (!result.success) {
      return {
        success: false,
        data: { message: result.data.message },
      };
    }

    return {
      success: true,
      data: {
        message: name ? `Generated ${name}.` : result.data.message,
        data: result.data.data as T,
      },
    };
  }
}

export function makeCreateModule(
  projectRoot: string,
  templatesDir: string,
): CreateModule.Execute {
  return new PipelineCreateModule(projectRoot, templatesDir);
}
