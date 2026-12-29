import { type HttpClient } from '../../config';
import { fail, ok, type Processor } from '../../shared/domain';
import { buildTemplateProps } from '../template-props';
import { GENERATED_VERSIONS } from '../versions';
import { addJsonDependency, removeJsonDependency } from './patch';
import { loadProject } from './project';
import { fileAction, runApiGeneration } from './run';

export async function generateHttp(input: {
  client: HttpClient;
  cwd?: string;
}): Promise<Processor<{ files: string[] }>> {
  const project = loadProject(input.cwd);
  if (!project.success || !project.data.data) {
    return fail(project.data.message);
  }

  const { root, config } = project.data.data;
  const props = {
    ...buildTemplateProps({ ...config, httpClient: input.client }),
    isAxios: input.client === 'axios',
    isFetch: input.client === 'fetch',
  };

  return runApiGeneration({
    projectRoot: root,
    message: `Generated ${input.client} HTTP client.`,
    updateConfig: (current) => ({ ...current, httpClient: input.client }),
    actions: [
      fileAction('make/http/http.ts.ejs', 'packages/sdk/src/http.ts', props, {
        template: 'make/http/http.test.ts.ejs',
        target: 'packages/sdk/test/http.test.ts',
      }),
    ],
    after: () => {
      if (input.client === 'axios') {
        const added = addJsonDependency(
          root,
          'packages/sdk/package.json',
          'dependencies',
          'axios',
          GENERATED_VERSIONS.axios,
        );
        if (!added.success) {
          return added;
        }
      } else {
        const removed = removeJsonDependency(
          root,
          'packages/sdk/package.json',
          'dependencies',
          'axios',
        );
        if (!removed.success) {
          return removed;
        }
      }

      return ok('HTTP client wiring completed.');
    },
  });
}
