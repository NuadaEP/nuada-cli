import { generateFrontendArtifact } from './generate-frontend';
import {
  generateAdapter,
  generateAuthentication,
  generateController,
  generateHttp,
  generateModel,
  generateMulter,
  generateScaffold,
  generateValidator,
} from './api';
import { type GeneratePlan } from '../prompts/generate';
import { type Processor } from '../shared/domain';

export async function executeGeneratePlan(
  plan: GeneratePlan,
  cwd = process.cwd(),
): Promise<Processor<{ files: string[] } | unknown>> {
  switch (plan.kind) {
    case 'crud':
      return generateScaffold({
        context: plan.context,
        name: plan.name,
        fields: plan.fields,
        cwd,
      });
    case 'auth':
      return generateAuthentication({
        auth: 'jwt',
        oauthStrategies: [],
        cwd,
      });
    case 'upload':
      return generateMulter({
        options: {
          cardinality: 'single',
          mime: ['all'],
        },
        cwd,
      });
    case 'model':
      return generateModel({
        context: plan.context,
        name: plan.name,
        fields: plan.fields,
        isAggregate: plan.isAggregate,
        cwd,
      });
    case 'controller':
      return generateController({
        context: plan.context,
        name: plan.name,
        isPublic: plan.isPublic,
        cwd,
      });
    case 'validator':
      return generateValidator({
        name: plan.name,
        fields: plan.fields,
        cwd,
      });
    case 'adapter':
      return generateAdapter({
        name: plan.name,
        target: plan.target,
        cwd,
      });
    case 'http':
      return generateHttp({
        client: plan.client,
        cwd,
      });
    case 'page':
    case 'component':
      return generateFrontendArtifact({
        artifact: plan.kind,
        name: plan.name,
        options: { [plan.target]: true },
        cwd,
      });
    case 'context':
      return generateFrontendArtifact({
        artifact: 'context',
        name: plan.name,
        options: { [plan.target]: true },
        fields: plan.fields,
        cwd,
      });
  }
}
