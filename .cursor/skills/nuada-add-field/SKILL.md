---
name: nuada-add-field
description: Add a field to an existing Nuada model. Use when the request is a new column, property, or relation on a generated entity.
---

# nuada-add-field

Read `nuada.manifest.json` and the entity under `apps/api/src/context/<context>/domain/modules/`.

## Typical diff

1. Add the field to the Prisma model in `packages/database/prisma/schema.prisma`.
2. Add the field to the domain entity `create()`, validation, getter, and `toRecord()`.
3. Update the mapper, Zod HTTP validator, SDK schema, and tests.

There is no `make:*` that edits an existing model in place. Recreate with `nuada make:model` only when the model does not exist yet.

## Do not

- Put the field only on the controller or Prisma adapter
- Import Prisma or Express from the domain module
- Skip the parallel test under `apps/api/test/context/`
