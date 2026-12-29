import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { readNuadaConfig } from '../src/config/io';
import { mapFields } from '../src/generators/api/fields';
import { artifactNames, pluralize } from '../src/generators/api/names';
import { parseMaxSize, resolveMimeTypes } from '../src/generators/api/multer';

const cli = path.join(__dirname, '..', 'bin', 'nuada');

function run(args: string[], cwd: string) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    cwd,
  });
}

function createProject(protocol: 'rest' | 'graphql' = 'rest'): string {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-api-'));
  const created = run(
    [
      'new',
      'ledger',
      '--yes',
      '--api-only',
      '--database',
      'sqlite',
      '--protocol',
      protocol,
    ],
    cwd,
  );
  expect(created.status).toBe(0);
  return path.join(cwd, 'ledger');
}

describe('api generator helpers', () => {
  it('maps fields and plural names', () => {
    expect(pluralize('invoice')).toBe('invoices');
    expect(pluralize('category')).toBe('categories');
    expect(artifactNames('billing', 'invoice').pluralPascal).toBe('Invoices');
    expect(mapFields([{ name: 'amount', type: 'number' }], false)[0]).toMatchObject({
      tsType: 'number',
      prismaType: 'Float',
    });
  });

  it('parses multer size and mime flags', () => {
    expect(parseMaxSize('5mb')).toBe(5 * 1024 * 1024);
    expect(resolveMimeTypes(['pdf', 'png'])).toEqual(['application/pdf', 'image/png']);
    expect(resolveMimeTypes(['all'])).toEqual([]);
  });
});

describe('api make commands', () => {
  it('generates model, controller, validator, http, auth, and multer artifacts', () => {
    const root = createProject('rest');

    expect(
      run(['make:model', 'billing', 'invoice', 'amount:number', 'paid:boolean'], root)
        .status,
    ).toBe(0);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/billing/domain/modules/entities/invoice.entity.ts',
        ),
      ),
    ).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/test/context/billing/domain/modules/entities/invoice.entity.test.ts',
        ),
      ),
    ).toBe(true);
    const invoiceEntity = fs.readFileSync(
      path.join(
        root,
        'apps/api/src/context/billing/domain/modules/entities/invoice.entity.ts',
      ),
      'utf8',
    );
    expect(invoiceEntity).toContain('export class InvoiceEntity extends Entity');
    expect(invoiceEntity).toContain("from 'types-ddd'");
    expect(invoiceEntity.indexOf('public static create')).toBeLessThan(
      invoiceEntity.indexOf('get amount'),
    );
    expect(invoiceEntity).not.toContain('static from');
    expect(
      fs.existsSync(path.join(root, 'apps/api/src/shared/domain/base.repository.ts')),
    ).toBe(true);
    expect(
      fs.readFileSync(
        path.join(
          root,
          'apps/api/src/context/billing/domain/repositories/invoice.repository.ts',
        ),
        'utf8',
      ),
    ).toContain('extends BaseRepository<InvoiceEntity>');
    expect(
      fs.readFileSync(
        path.join(
          root,
          'apps/api/src/context/billing/infra/repositories/prisma-invoice.repository.ts',
        ),
        'utf8',
      ),
    ).toContain('.upsert(');
    expect(
      fs.readFileSync(
        path.join(root, 'packages/database/prisma/schema.prisma'),
        'utf8',
      ),
    ).toContain('model Invoice');
    expect(
      fs.existsSync(
        path.join(
          root,
          'packages/database/prisma/migrations/20260101000000_create_invoice/migration.sql',
        ),
      ),
    ).toBe(true);

    expect(
      run(['make:controller', 'billing', 'invoice', '--public'], root).status,
    ).toBe(0);
    expect(
      fs.readFileSync(
        path.join(
          root,
          'apps/api/src/context/billing/infra/presentation/invoice.controller.ts',
        ),
        'utf8',
      ),
    ).toContain('@Public()');
    expect(fs.readFileSync(path.join(root, 'apps/api/src/app.ts'), 'utf8')).toContain(
      'invoiceRoutes',
    );
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/billing/infra/presentation/validators/invoice.validator.ts',
        ),
      ),
    ).toBe(true);
    expect(
      fs.readFileSync(
        path.join(
          root,
          'apps/api/src/context/billing/infra/presentation/invoice.routes.ts',
        ),
        'utf8',
      ),
    ).toContain('validateBody(createInvoiceBodySchema)');

    expect(
      run(['make:validator', 'invoice', 'amount:number', 'paid:boolean'], root).status,
    ).toBe(0);
    expect(fs.existsSync(path.join(root, 'packages/sdk/src/invoice.ts'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'packages/sdk/test/invoice.test.ts'))).toBe(
      true,
    );

    expect(
      run(['make:adapter', 'mailer', '--yes', '--context', 'shared'], root).status,
    ).toBe(0);
    expect(
      fs.existsSync(path.join(root, 'apps/api/src/shared/adapters/mailer.adapter.ts')),
    ).toBe(true);

    expect(
      run(['make:adapter', 'ledger', '--yes', '--context', 'sample'], root).status,
    ).toBe(0);
    expect(
      fs.existsSync(
        path.join(root, 'apps/api/src/context/sample/infra/adapters/ledger.adapter.ts'),
      ),
    ).toBe(true);
    expect(
      fs.readFileSync(
        path.join(root, 'apps/api/src/context/sample/sample.container.ts'),
        'utf8',
      ),
    ).toContain('LedgerAdapter');

    expect(run(['make:http', '--axios', '--yes'], root).status).toBe(0);
    expect(
      fs.readFileSync(path.join(root, 'packages/sdk/src/http.ts'), 'utf8'),
    ).toContain('axios');
    expect(readNuadaConfig(root).data.data?.httpClient).toBe('axios');

    expect(run(['make:auth', '--jwt', '--yes'], root).status).toBe(0);
    expect(
      fs.existsSync(path.join(root, 'apps/api/src/shared/auth/jwt.adapter.ts')),
    ).toBe(true);
    expect(
      fs.readFileSync(
        path.join(root, 'apps/api/src/shared/auth/auth.middleware.ts'),
        'utf8',
      ),
    ).toContain('isPublicPath');

    expect(
      run(
        [
          'make:multer',
          '--yes',
          '--cardinality',
          'array',
          '--mime',
          'pdf,png',
          '--max-size',
          '5mb',
        ],
        root,
      ).status,
    ).toBe(0);
    expect(
      fs.readFileSync(path.join(root, 'apps/api/src/shared/http/upload.ts'), 'utf8'),
    ).toContain("upload.array('files')");
    expect(fs.readFileSync(path.join(root, 'apps/api/package.json'), 'utf8')).toContain(
      'multer',
    );

    expect(readNuadaConfig(root).data.data?.contexts).toEqual(
      expect.arrayContaining(['sample', 'billing']),
    );
  });

  it('types the multer allow-list when every mime is accepted', () => {
    const root = createProject('rest');
    const result = run(
      ['make:multer', '--yes', '--cardinality', 'single', '--mime', 'all'],
      root,
    );
    expect(result.status).toBe(0);
    expect(
      fs.readFileSync(path.join(root, 'apps/api/src/shared/http/upload.ts'), 'utf8'),
    ).toContain('const allowed: string[] = [];');
  });

  it('generates a rest scaffold with zod HTTP validators', () => {
    const root = createProject('rest');
    const result = run(
      ['make:scaffold', 'catalog', 'product', 'title:string', 'price:number'],
      root,
    );
    expect(result.status).toBe(0);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/catalog/infra/presentation/validators/product.validator.ts',
        ),
      ),
    ).toBe(true);
    expect(
      fs.readFileSync(
        path.join(
          root,
          'apps/api/src/context/catalog/infra/presentation/product.routes.ts',
        ),
        'utf8',
      ),
    ).toContain('validateBody(createProductBodySchema)');
    expect(fs.existsSync(path.join(root, 'packages/sdk/src/product.ts'))).toBe(true);
  });

  it('generates a graphql scaffold with resolver wiring', () => {
    const root = createProject('graphql');
    const result = run(
      ['make:scaffold', 'catalog', 'product', 'title:string', 'price:number'],
      root,
    );
    expect(result.status).toBe(0);
    expect(
      fs.existsSync(
        path.join(
          root,
          'apps/api/src/context/catalog/infra/presentation/product.resolver.ts',
        ),
      ),
    ).toBe(true);
    expect(
      fs.readFileSync(
        path.join(root, 'apps/api/src/shared/http/graphql-schema.ts'),
        'utf8',
      ),
    ).toContain('products:');
    expect(
      fs.readFileSync(
        path.join(root, 'apps/api/src/shared/http/graphql-schema.ts'),
        'utf8',
      ),
    ).toContain('createProduct');
    expect(fs.existsSync(path.join(root, 'packages/sdk/src/product.ts'))).toBe(true);
  });

  it('generates an aggregate under domain/modules/aggregates with --aggregate', () => {
    const root = createProject('rest');
    expect(
      run(['make:model', 'billing', 'order', 'total:number', '--aggregate'], root)
        .status,
    ).toBe(0);
    const orderAggregate = fs.readFileSync(
      path.join(
        root,
        'apps/api/src/context/billing/domain/modules/aggregates/order.aggregate.ts',
      ),
      'utf8',
    );
    expect(orderAggregate).toContain('export class OrderAggregate extends Aggregate');
    expect(orderAggregate.indexOf('public static create')).toBeLessThan(
      orderAggregate.indexOf('get total'),
    );
  });

  it('rejects api generators when the slice has no api', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nuada-api-'));
    expect(run(['new', 'studio', '--yes', '--web-only'], cwd).status).toBe(0);
    const result = run(
      ['make:model', 'billing', 'invoice', 'amount:number'],
      path.join(cwd, 'studio'),
    );
    expect(result.status).not.toBe(0);
  });
});
