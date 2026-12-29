import { fail, ok, type Processor } from '../shared/domain';
import { type NuadaApps, type Slice, SLICES } from './types';

const SLICE_APPS: Record<Slice, NuadaApps> = {
  full: { api: true, web: true, mobile: true },
  'api-only': { api: true, web: false, mobile: false },
  'web-only': { api: false, web: true, mobile: false },
  'mobile-only': { api: false, web: false, mobile: true },
  'api-web': { api: true, web: true, mobile: false },
  'api-mobile': { api: true, web: false, mobile: true },
  'mobile-web': { api: false, web: true, mobile: true },
};

export function isSlice(value: string): value is Slice {
  return (SLICES as readonly string[]).includes(value);
}

export function appsFromSlice(slice: Slice): NuadaApps {
  return { ...SLICE_APPS[slice] };
}

export function sliceFromApps(apps: NuadaApps): Processor<Slice> {
  const match = (Object.entries(SLICE_APPS) as Array<[Slice, NuadaApps]>).find(
    ([, candidate]) =>
      candidate.api === apps.api &&
      candidate.web === apps.web &&
      candidate.mobile === apps.mobile,
  );

  if (!match) {
    return fail('No slice matches the selected apps.');
  }

  return ok('Slice resolved from apps.', match[0]);
}

export function selectedSliceFlags(flags: Record<string, unknown>): Slice[] {
  return SLICES.filter((slice) => {
    const camel = slice.replace(/-([a-z])/g, (_, letter: string) =>
      letter.toUpperCase(),
    );
    return Boolean(flags[slice] ?? flags[camel]);
  });
}

export function hasSliceFlag(flags: Record<string, unknown>): boolean {
  return selectedSliceFlags(flags).length > 0;
}

export function parseSliceFlags(flags: Record<string, unknown>): Processor<Slice> {
  const selected = selectedSliceFlags(flags);

  if (selected.length > 1) {
    return fail(`Choose only one slice flag. Received: ${selected.join(', ')}.`);
  }

  return ok('Slice resolved.', selected[0] ?? 'full');
}
