import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createDefaultConfig } from '../src/config/defaults';
import { findProjectRoot, readNuadaConfig, writeNuadaConfig } from '../src/config/io';
import { validateNuadaConfig } from '../src/config/validate';

describe('nuada.config.json', () => {
  it('validates a default full config', () => {
    const result = validateNuadaConfig(createDefaultConfig('demo'));
    expect(result.success).toBe(true);
  });

  it('rejects a non-boolean rsa flag', () => {
    const config = createDefaultConfig('demo') as { rsa?: unknown };
    config.rsa = 'yes';
    expect(validateNuadaConfig(config).success).toBe(false);
  });

  it('rejects a mismatched slice and apps map', () => {
    const config = createDefaultConfig('demo');
    config.apps.mobile = false;
    expect(validateNuadaConfig(config).success).toBe(false);
  });

  it('writes, reads, and finds the project root', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-config-'));
    const nested = path.join(root, 'apps', 'api');
    fs.mkdirSync(nested, { recursive: true });

    const written = writeNuadaConfig(root, createDefaultConfig('demo'));
    expect(written.success).toBe(true);

    const found = findProjectRoot(nested);
    expect(found.success).toBe(true);
    expect(found.data.data).toBe(root);

    const loaded = readNuadaConfig(root);
    expect(loaded.success).toBe(true);
    expect(loaded.data.data?.name).toBe('demo');
  });
});
