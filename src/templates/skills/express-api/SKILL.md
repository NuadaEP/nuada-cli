---
name: express-api
description: Work inside a Nuada Express API. Use after the CLI has generated structure, when editing controllers, use-cases, domain, or Prisma adapters.
---

# express-api

The API is Express, TypeScript, ports and adapters, `tsyringe`, Prisma, and Zod.

## Layout

```
apps/api/src/context/<context>/
  application/usecases/
  domain/modules/{aggregates,entities,value-objects}/
  domain/repositories/
  infra/presentation/
  infra/repositories/
  <context>.container.ts
apps/api/src/shared/
apps/api/test/context/
```

Flow: controller → use-case → domain. The Prisma adapter implements the domain port. Domain does not import HTTP, Express, or the database.

## Results

Use `types-ddd` `Result` (`Ok`, `Fail`, `isOk`, `isFail`, `value`, `error`) in domain factories, repository ports and adapters, use-cases, and mappers. Controllers and GraphQL resolvers are the boundary: they map a failed `Result` to HTTP status or thrown errors and return DTOs on success — not `Result` in JSON payloads.

Repository ports extend `BaseRepository<TEntity>` in `apps/api/src/shared/domain/base.repository.ts` (`list`, `findById`, `save` as upsert, `destroy`). Prisma adapters use `upsert` for `save`.

HTTP payloads are validated with Zod in `infra/presentation/validators/` and `validateBody` / `validateQuery` / `validateParams` from `apps/api/src/shared/http/validate.ts` on Express routes. SDK packages mirror DTO schemas for clients.

Generate outbound adapters with `nuada make:adapter <name>` (context `infra/adapters/` or `apps/api/src/shared/adapters/`).

## Auth

`@Public()` marks a public endpoint. Without it the endpoint is private. JWT is the default.

## After generation

Edit business rules in use-cases and domain. Keep tests in the parallel `apps/api/test/` tree.
