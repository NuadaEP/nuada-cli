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

## Auth

`@Public()` marks a public endpoint. Without it the endpoint is private. JWT is the default.

## After generation

Edit business rules in use-cases and domain. Keep tests in the parallel `apps/api/test/` tree.
