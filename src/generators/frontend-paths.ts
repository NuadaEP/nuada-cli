import { toKebabCase } from '../naming';
import { type FrontendTarget } from './frontend-target';

export function frontendTestPath(sourcePath: string): string {
  return sourcePath.replace('/src/', '/test/').replace(/\.tsx?$/, '.test.ts');
}

export function componentSourcePath(target: FrontendTarget, name: string): string {
  const kebab = toKebabCase(name);
  return target === 'web'
    ? `apps/web/src/components/${kebab}.tsx`
    : `apps/mobile/src/components/${kebab}.tsx`;
}

export function componentHelperPath(name: string): string {
  return `apps/mobile/src/components/${toKebabCase(name)}-label.ts`;
}

export function pageSourcePath(
  target: FrontendTarget,
  name: string,
  isNext: boolean,
): string {
  const kebab = toKebabCase(name);

  if (target === 'mobile') {
    return `apps/mobile/src/screens/${kebab}-screen.tsx`;
  }

  if (isNext) {
    return `apps/web/src/app/${kebab}/page.tsx`;
  }

  return `apps/web/src/pages/${kebab}-page.tsx`;
}

export function pageHelperPath(name: string): string {
  return `apps/mobile/src/screens/${toKebabCase(name)}-title.ts`;
}

export function contextSourcePath(target: FrontendTarget, name: string): string {
  const kebab = toKebabCase(name);
  return target === 'web'
    ? `apps/web/src/contexts/${kebab}-context.tsx`
    : `apps/mobile/src/contexts/${kebab}-context.tsx`;
}
