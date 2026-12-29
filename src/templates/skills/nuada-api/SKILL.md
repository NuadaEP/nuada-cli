---
name: nuada-api
description: Generate Express API structure with Nuada make commands. Use when apps/api exists and the request is auth, controller, model, scaffold, validator, upload, or HTTP client.
---

# nuada-api

Requires `apps/api` in `nuada.config.json`. Map the request to a command. Then edit domain rules only.

## Map

| Request | Command |
| --- | --- |
| Auth | `nuada make:authentication --jwt` or `--oauth:<strategy>` |
| Controller / resolver | `nuada make:controller <context> <name> [--public]` |
| Model | `nuada make:model <context> <name> <field:type>` |
| Full module | `nuada make:scaffold <context> <name> <field:type>` |
| Validator | `nuada make:validator <name> <field:type>` |
| HTTP client | `nuada make:http --fetch` or `--axios` |
| Upload | `nuada make:multer --yes --cardinality single --mime all` |
| Outbound adapter | `nuada make:adapter <name> --yes --context <context>\|shared` |

## After the command

Check `apps/api/src/context/<context>/`, HTTP Zod validators in `infra/presentation/validators/`, parallel tests in `apps/api/test/context/<context>/`, and SDK schemas in `packages/sdk`.

## Do not

- Write controllers, Prisma models, or Zod schemas by hand when the command exists
- Put domain files under `contexts/` — the generator writes `context/`
- Import Express or Prisma from domain modules
