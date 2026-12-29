import { type NuadaApps } from '../config';
import { fail, ok, type Processor } from '../shared/domain';

export type FrontendTarget = 'web' | 'mobile';

export function resolveFrontendTarget(
  command: string,
  options: Record<string, unknown>,
  apps: NuadaApps,
): Processor<FrontendTarget> {
  if (options.web && options.mobile) {
    return fail('Choose only one of --web or --mobile.');
  }

  if (options.mobile) {
    if (!apps.mobile) {
      return fail(`${command} --mobile requires apps.mobile.`);
    }
    return ok('Frontend target resolved.', 'mobile');
  }

  if (options.web) {
    if (!apps.web) {
      return fail(`${command} --web requires apps.web.`);
    }
    return ok('Frontend target resolved.', 'web');
  }

  if (apps.web) {
    return ok('Frontend target resolved.', 'web');
  }

  if (apps.mobile) {
    return ok('Frontend target resolved.', 'mobile');
  }

  return fail(`${command} requires apps.web or apps.mobile.`);
}
