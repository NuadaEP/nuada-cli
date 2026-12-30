# Architecture

English first. Português abaixo.

## English

Nuada generates a pnpm + Turborepo monorepo.

- `apps/api`: Express, TypeScript, ports and adapters, `tsyringe`, Prisma, Zod. REST or GraphQL Yoga. Server bootstrap enables Helmet, CORS, and a rate limiter. JWT uses HMAC by default, or RS256 when RSA was configured at project start.
- `apps/web`: Next.js by default, or React + Vite with `--react`. Tailwind CSS is preconfigured; sample pages and `make:*` web output use `packages/ui` layout primitives.
- `apps/mobile`: Expo + NativeWind + Context API, sharing `packages/ui` tokens via `tailwind-preset.cjs`.
- `packages/database`, `packages/domain-types`, `packages/sdk`, and `packages/ui` when web and/or mobile are enabled.

Canonical API path: `apps/api/src/context/<bounded-context>/`.

```
application/usecases/
domain/modules/{aggregates,entities,value-objects}/
domain/repositories/
infra/presentation/
infra/repositories/
<context>.container.ts
```

Flow: controller → use-case → domain. The Prisma adapter implements the domain port. Domain does not import HTTP, Express, or the database.

Generated API code uses `types-ddd` `Result` in domain, repositories, use-cases, and non-HTTP infra. Controllers and resolvers translate `Result` to HTTP or GraphQL responses at the edge.

Context repository ports extend `BaseRepository<T>` (`apps/api/src/shared/domain/base.repository.ts`): `list`, `findById`, `save` (upsert), `destroy`.

`@Public()` marks a public endpoint. Without it the endpoint is private.

The sample context lists and creates samples. `GET /samples` is public so the Tailwind or NativeWind screen can load the list. `POST /samples` stays private under JWT.

`nuada.config.json` stores the slice, apps, database, protocol, auth, RSA, web framework, and HTTP client. Later `make:*` commands read that file.

`nuada.manifest.json` lists contexts, models, adapters, and routes. Generators rebuild it after a successful command.

Generated projects receive `.agents/skills`, `.cursor/skills`, `skills-lock.json`, `AGENTS.md`, CI, and `quality/baseline.json`. After `make:*` or `recipe:*`, `docs/llm/last-delta.md` lists only the files that changed.

## Português

A Nuada gera um monorepo pnpm + Turborepo.

- `apps/api`: Express, TypeScript, ports and adapters, `tsyringe`, Prisma, Zod. REST ou GraphQL Yoga. O bootstrap liga Helmet, CORS e rate limiter. JWT usa HMAC por padrão, ou RS256 quando o RSA foi configurado no start.
- `apps/web`: Next.js por padrão, ou React + Vite com `--react`. Tailwind já vem configurado.
- `apps/mobile`: Expo + NativeWind + Context API.
- `packages/database`, `packages/domain-types`, `packages/sdk` e `packages/ui` quando houver interface.

Caminho canônico da API: `apps/api/src/context/<bounded-context>/`.

Fluxo: controller → use-case → domain. O adapter Prisma implementa a porta do domain. O domain não conhece HTTP, Express nem banco.

Domain, repositórios, use-cases e infra (exceto HTTP) usam `Result` do `types-ddd`. Controllers e resolvers traduzem `Result` na borda.

Portas de repositório estendem `BaseRepository<T>` (`list`, `findById`, `save` como upsert, `destroy`).

`@Public()` marca endpoint público. Sem o decorator o endpoint é privado.

`nuada.config.json` guarda o recorte e as respostas do setup, inclusive RSA. Os `make:*` leem esse arquivo. `nuada.manifest.json` lista contextos, models, adapters e rotas.
